import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'
import * as XLSX from 'xlsx'

// MongoDB connection
let client
let db

async function connectToMongo() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL)
    await client.connect()
    db = client.db(process.env.DB_NAME)
  }
  return db
}

// Helper function to handle CORS
function handleCORS(response) {
  response.headers.set('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*')
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  response.headers.set('Access-Control-Allow-Credentials', 'true')
  return response
}

// Parse Excel file
async function parseExcelFile(buffer, type) {
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  const sheetName = workbook.SheetNames[0]
  const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName])
  
  return data.map((row, index) => ({
    id: uuidv4(),
    ...row,
    uploadedAt: new Date(),
    type
  }))
}

export async function OPTIONS() {
  return handleCORS(new NextResponse(null, { status: 200 }))
}

export async function POST(request) {
  try {
    const db = await connectToMongo()
    const formData = await request.formData()
    const file = formData.get('file')
    const type = formData.get('type')
    
    console.log('File upload request for type:', type)
    
    if (!file) {
      return handleCORS(NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      ))
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const parsedData = await parseExcelFile(buffer, type)
    
    console.log(`Parsed ${parsedData.length} records for ${type}`)
    
    // Save to database
    const collectionName = `${type}_data`
    await db.collection(collectionName).deleteMany({}) // Clear existing data
    await db.collection(collectionName).insertMany(parsedData)
    
    console.log(`Saved ${parsedData.length} records to ${collectionName} collection`)
    
    return handleCORS(NextResponse.json({
      message: `${type} data uploaded successfully`,
      data: parsedData,
      count: parsedData.length
    }))
  } catch (error) {
    console.error('Upload error:', error)
    return handleCORS(NextResponse.json(
      { error: "Failed to process file" },
      { status: 500 }
    ))
  }
}
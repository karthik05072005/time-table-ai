import { MongoClient } from 'mongodb'
import { NextResponse } from 'next/server'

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

export async function OPTIONS() {
  return handleCORS(new NextResponse(null, { status: 200 }))
}

export async function GET(request) {
  try {
    const db = await connectToMongo()
    const type = new URL(request.url).searchParams.get('type')
    
    console.log('Data retrieval request for type:', type)
    
    if (!type) {
      return handleCORS(NextResponse.json(
        { error: "Type parameter is required" },
        { status: 400 }
      ))
    }
    
    const collectionName = `${type}_data`
    const data = await db.collection(collectionName).find({}).toArray()
    
    console.log(`Retrieved ${data.length} records from ${collectionName}`)
    
    return handleCORS(NextResponse.json(data))
  } catch (error) {
    console.error('Data retrieval error:', error)
    return handleCORS(NextResponse.json(
      { error: "Failed to retrieve data" },
      { status: 500 }
    ))
  }
}
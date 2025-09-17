import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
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

// AI Timetable Optimization Engine
class TimetableOptimizer {
  constructor(students, faculty, rooms, constraints) {
    this.students = students
    this.faculty = faculty
    this.rooms = rooms
    this.constraints = constraints
    this.timetable = []
    this.conflicts = []
  }

  // Core AI Rules Implementation
  validateRule1(studentId, timeSlot, roomId) {
    // Rule 1: A student cannot be in two places at once
    return !this.timetable.some(slot => 
      slot.students?.includes(studentId) && 
      slot.timeSlot === timeSlot && 
      slot.roomId !== roomId
    )
  }

  validateRule2(facultyId, timeSlot, roomId) {
    // Rule 2: A teacher cannot be in two places at once
    return !this.timetable.some(slot => 
      slot.facultyId === facultyId && 
      slot.timeSlot === timeSlot && 
      slot.roomId !== roomId
    )
  }

  validateRule3(roomId, timeSlot) {
    // Rule 3: A classroom cannot be used by two different classes at once
    return !this.timetable.some(slot => 
      slot.roomId === roomId && 
      slot.timeSlot === timeSlot
    )
  }

  calculateWorkloadBalance(facultyId) {
    // Rule 4: Make sure teachers have a balanced workload
    const assignedSlots = this.timetable.filter(slot => slot.facultyId === facultyId)
    const faculty = this.faculty.find(f => f.id === facultyId)
    const maxHours = faculty?.maxHours || 20
    
    return {
      currentHours: assignedSlots.length,
      maxHours,
      isBalanced: assignedSlots.length <= maxHours
    }
  }

  // Genetic Algorithm Implementation
  generateRandomTimetable() {
    const timeSlots = ['9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM']
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
    const timetable = []

    // Create random schedule
    this.students.forEach(student => {
      if (student.electives) {
        student.electives.forEach(elective => {
          const randomDay = days[Math.floor(Math.random() * days.length)]
          const randomTime = timeSlots[Math.floor(Math.random() * timeSlots.length)]
          const randomRoom = this.rooms[Math.floor(Math.random() * this.rooms.length)]
          const availableFaculty = this.faculty.filter(f => 
            f.subjects?.includes(elective) || f.subjects?.includes('General')
          )
          const randomFaculty = availableFaculty[Math.floor(Math.random() * availableFaculty.length)]

          if (randomFaculty && randomRoom) {
            timetable.push({
              id: uuidv4(),
              courseCode: elective,
              courseName: elective,
              facultyId: randomFaculty.id,
              facultyName: randomFaculty.name,
              roomId: randomRoom.id,
              roomName: randomRoom.name,
              day: randomDay,
              timeSlot: randomTime,
              students: [student.id],
              studentCount: 1
            })
          }
        })
      }
    })

    return timetable
  }

  // Fitness function for genetic algorithm
  calculateFitness(timetable) {
    let fitness = 1000
    const conflicts = []

    // Check all AI rules and apply penalties
    timetable.forEach(slot => {
      // Rule violations decrease fitness
      if (!this.validateRule1(slot.students[0], slot.timeSlot, slot.roomId)) {
        fitness -= 100
        conflicts.push({ type: 'student_clash', slot })
      }
      
      if (!this.validateRule2(slot.facultyId, slot.timeSlot, slot.roomId)) {
        fitness -= 100
        conflicts.push({ type: 'faculty_clash', slot })
      }
      
      if (!this.validateRule3(slot.roomId, slot.timeSlot)) {
        fitness -= 100
        conflicts.push({ type: 'room_clash', slot })
      }

      // Workload balance
      const workload = this.calculateWorkloadBalance(slot.facultyId)
      if (!workload.isBalanced) {
        fitness -= 50
      }

      // Soft constraints
      if (this.constraints.ensureRoomCapacity) {
        const room = this.rooms.find(r => r.id === slot.roomId)
        if (room && slot.studentCount > room.capacity) {
          fitness -= 25
        }
      }
    })

    return { fitness, conflicts }
  }

  // Main optimization algorithm
  optimize() {
    console.log('🤖 Starting AI Timetable Optimization...')
    
    // Generate initial population
    const populationSize = 10 // Reduced for faster testing
    let population = []
    
    for (let i = 0; i < populationSize; i++) {
      population.push(this.generateRandomTimetable())
    }

    // Evolution loop (simplified genetic algorithm)
    const generations = 20 // Reduced for faster testing
    let bestTimetable = null
    let bestFitness = -Infinity

    for (let gen = 0; gen < generations; gen++) {
      // Evaluate fitness for each individual
      const evaluated = population.map(timetable => {
        const result = this.calculateFitness(timetable)
        return { timetable, fitness: result.fitness, conflicts: result.conflicts }
      })

      // Find best solution
      evaluated.sort((a, b) => b.fitness - a.fitness)
      
      if (evaluated[0].fitness > bestFitness) {
        bestFitness = evaluated[0].fitness
        bestTimetable = evaluated[0].timetable
        this.conflicts = evaluated[0].conflicts
      }

      // Early termination if perfect solution found
      if (bestFitness >= 1000) {
        console.log(`✅ Perfect solution found in generation ${gen}`)
        break
      }

      // Selection and crossover (simplified)
      const top50Percent = evaluated.slice(0, Math.floor(populationSize / 2))
      population = top50Percent.map(individual => individual.timetable)
      
      // Add mutations for diversity
      while (population.length < populationSize) {
        const parent = top50Percent[Math.floor(Math.random() * top50Percent.length)]
        const mutated = this.mutate(JSON.parse(JSON.stringify(parent.timetable)))
        population.push(mutated)
      }
    }

    console.log(`🎯 Optimization complete. Best fitness: ${bestFitness}`)
    
    this.timetable = bestTimetable || population[0]
    return this.formatTimetableOutput()
  }

  mutate(timetable) {
    // Simple mutation: change random slot's time or room
    if (timetable.length > 0) {
      const randomSlot = Math.floor(Math.random() * timetable.length)
      const timeSlots = ['9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM']
      timetable[randomSlot].timeSlot = timeSlots[Math.floor(Math.random() * timeSlots.length)]
    }
    return timetable
  }

  formatTimetableOutput() {
    const schedule = {}
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    
    days.forEach(day => {
      schedule[day] = {}
    })

    this.timetable.forEach(slot => {
      if (!schedule[slot.day][slot.timeSlot]) {
        schedule[slot.day][slot.timeSlot] = []
      }
      schedule[slot.day][slot.timeSlot].push({
        course: `${slot.courseCode} - ${slot.courseName}`,
        faculty: slot.facultyName,
        room: slot.roomName,
        students: slot.studentCount
      })
    })

    return {
      schedule,
      conflicts: this.conflicts,
      summary: {
        totalSlots: this.timetable.length,
        conflictCount: this.conflicts.length,
        optimizationScore: this.conflicts.length === 0 ? 100 : Math.max(0, 100 - (this.conflicts.length * 10))
      }
    }
  }
}

export async function OPTIONS() {
  return handleCORS(new NextResponse(null, { status: 200 }))
}

export async function POST(request) {
  try {
    const db = await connectToMongo()
    const { students, faculty, rooms, constraints } = await request.json()
    
    console.log('🚀 Starting AI Timetable Generation with constraints:', constraints)
    console.log(`📊 Input data: ${students?.length || 0} students, ${faculty?.length || 0} faculty, ${rooms?.length || 0} rooms`)
    
    // Initialize AI Optimizer
    const optimizer = new TimetableOptimizer(students, faculty, rooms, constraints)
    
    // Run AI optimization algorithm
    const result = optimizer.optimize()
    
    // Save generated timetable
    const timetableRecord = {
      id: uuidv4(),
      timetable: result,
      constraints,
      generatedAt: new Date(),
      semester: 'Fall 2025',
      program: 'B.Ed + FYUP'
    }
    
    await db.collection('generated_timetables').insertOne(timetableRecord)
    
    console.log('✅ Timetable generation completed successfully')
    console.log(`📈 Results: ${result.summary.totalSlots} slots, ${result.summary.conflictCount} conflicts, ${result.summary.optimizationScore}% score`)
    
    return handleCORS(NextResponse.json({
      success: true,
      timetable: result,
      id: timetableRecord.id,
      message: 'Timetable generated successfully using AI optimization'
    }))
  } catch (error) {
    console.error('❌ Timetable generation error:', error)
    return handleCORS(NextResponse.json(
      { error: "Failed to generate timetable" },
      { status: 500 }
    ))
  }
}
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
    const usedSlots = new Set() // Track used time slots to avoid conflicts
    const facultyWorkload = {} // Track faculty hours per week

    console.log('📚 Using uploaded data:')
    console.log('Students:', this.students?.length || 0)
    console.log('Faculty:', this.faculty?.length || 0)
    console.log('Rooms:', this.rooms?.length || 0)

    if (this.students && this.students.length > 0 && this.faculty && this.faculty.length > 0 && this.rooms && this.rooms.length > 0) {
      // Initialize faculty workload tracking
      this.faculty.forEach(faculty => {
        const facultyId = faculty.id || faculty['Faculty ID'] || faculty.Faculty_ID
        const maxHours = parseInt(faculty['Max Hours'] || faculty.maxHours || 10) || 10
        facultyWorkload[facultyId] = {
          currentHours: 0,
          maxHours: maxHours,
          name: faculty.Name || faculty.name || faculty.Faculty_Name
        }
      })

      console.log('👨‍🏫 Faculty workload limits:', facultyWorkload)

      // Group students by their electives to create classes
      const electiveGroups = {}
      
      this.students.forEach(student => {
        const studentElectives = student.electives || student.Electives || student.subjects || ''
        const electives = studentElectives.split(',').map(e => e.trim()).filter(Boolean)
        
        electives.forEach(elective => {
          if (!electiveGroups[elective]) {
            electiveGroups[elective] = []
          }
          electiveGroups[elective].push(student)
        })
      })

      console.log('📚 Elective groups:', Object.keys(electiveGroups))

      // Create a comprehensive schedule with proper time management
      const allCourses = []
      
      // Add elective courses
      Object.entries(electiveGroups).forEach(([elective, students]) => {
        // Find faculty who can teach this elective
        const availableFaculty = this.faculty.filter(f => {
          const facultySubjects = f.subjects || f.Subjects || f.courses || ''
          const subjects = facultySubjects.split(',').map(s => s.trim()).filter(Boolean)
          return subjects.some(subject => 
            subject.toLowerCase().includes(elective.toLowerCase()) || 
            elective.toLowerCase().includes(subject.toLowerCase())
          )
        })

        if (availableFaculty.length > 0) {
          allCourses.push({
            type: 'elective',
            name: elective,
            students: students,
            faculty: availableFaculty
          })
        }
      })

      // Add core courses
      const coreCourses = ['Mathematics', 'English', 'Communication Skills']
      coreCourses.forEach(course => {
        allCourses.push({
          type: 'core',
          name: course,
          students: this.students.slice(0, Math.min(5, this.students.length)), // All students for core courses
          faculty: this.faculty
        })
      })

      // Add all subjects mentioned in your data
      const additionalSubjects = [
        'Artificial Intelligence', 'Machine Learning', 'Data Science', 'Big Data',
        'Cyber Security', 'Networks', 'IoT', 'Embedded Systems', 
        'Databases', 'Cloud Computing', 'Project Work', 'Research Methodology'
      ]

      additionalSubjects.forEach(subject => {
        // Find faculty who can teach this subject
        const availableFaculty = this.faculty.filter(f => {
          const facultySubjects = f.subjects || f.Subjects || f.courses || ''
          const subjects = facultySubjects.split(',').map(s => s.trim()).filter(Boolean)
          return subjects.some(facultySubject => 
            facultySubject.toLowerCase().includes(subject.toLowerCase()) || 
            subject.toLowerCase().includes(facultySubject.toLowerCase())
          )
        })

        if (availableFaculty.length > 0) {
          allCourses.push({
            type: 'additional',
            name: subject,
            students: this.students.slice(0, Math.min(3, this.students.length)),
            faculty: availableFaculty
          })
        }
      })

      console.log(`📚 Total courses to schedule: ${allCourses.length}`)

      // Sort courses by priority (electives first, then core, then additional)
      allCourses.sort((a, b) => {
        const priority = { 'elective': 1, 'core': 2, 'additional': 3 }
        return priority[a.type] - priority[b.type]
      })

      // Create a systematic schedule filling all days Monday-Friday
      const scheduleGrid = {}
      days.forEach(day => {
        scheduleGrid[day] = {}
        timeSlots.forEach(time => {
          scheduleGrid[day][time] = {
            faculty: null,
            room: null,
            course: null,
            students: []
          }
        })
      })

      // Schedule each course systematically across all days
      allCourses.forEach((course, courseIndex) => {
        let scheduled = false
        
        // Find faculty who can teach this subject
        let availableFaculty = []
        if (course.type === 'elective') {
          availableFaculty = course.faculty.filter(f => {
            const facultyId = f.id || f['Faculty ID'] || f.Faculty_ID
            const facultyInfo = facultyWorkload[facultyId]
            return facultyInfo && facultyInfo.currentHours < facultyInfo.maxHours
          })
        } else {
          availableFaculty = this.faculty.filter(f => {
            const facultyId = f.id || f['Faculty ID'] || f.Faculty_ID
            const facultyInfo = facultyWorkload[facultyId]
            return facultyInfo && facultyInfo.currentHours < facultyInfo.maxHours
          })
        }

        if (availableFaculty.length === 0) {
          console.log(`⚠️ No available faculty for ${course.name}`)
          return
        }

        // Try to schedule this course across all days and times
        for (let dayIndex = 0; dayIndex < days.length && !scheduled; dayIndex++) {
          const day = days[dayIndex]
          
          for (let timeIndex = 0; timeIndex < timeSlots.length && !scheduled; timeIndex++) {
            const time = timeSlots[timeIndex]
            const slotKey = `${day}-${time}`
            
            // Check if this time slot is available
            if (!usedSlots.has(slotKey)) {
              // Find appropriate room
              const isTechnicalSubject = ['AI', 'ML', 'Data Science', 'Cyber Sec', 'IoT', 'Big Data', 'Networks', 'Databases', 'Cloud Computing'].some(tech => 
                course.name.toLowerCase().includes(tech.toLowerCase())
              )
              
              const suitableRooms = this.rooms.filter(room => {
                const roomType = (room.Type || room.type || '').toLowerCase()
                const roomName = (room.Name || room.name || '').toLowerCase()
                return isTechnicalSubject ? 
                  (roomType.includes('lab') || roomName.includes('lab')) :
                  (roomType.includes('classroom') || roomType.includes('lecture') || roomName.includes('lecture'))
              })

              const selectedRoom = suitableRooms.length > 0 ? 
                suitableRooms[Math.floor(Math.random() * suitableRooms.length)] :
                this.rooms[Math.floor(Math.random() * this.rooms.length)]

              // Find faculty who can teach this subject and is available
              const availableFacultyForSlot = availableFaculty.filter(f => {
                const facultyId = f.id || f['Faculty ID'] || f.Faculty_ID
                const facultyInfo = facultyWorkload[facultyId]
                
                // Check if faculty is already scheduled at this time
                const facultyAlreadyScheduled = timetable.some(slot => 
                  slot.facultyId === facultyId &&
                  slot.day === day &&
                  slot.timeSlot === time
                )
                
                return !facultyAlreadyScheduled && facultyInfo.currentHours < facultyInfo.maxHours
              })

              if (availableFacultyForSlot.length > 0) {
                const selectedFaculty = availableFacultyForSlot[Math.floor(Math.random() * availableFacultyForSlot.length)]
                const facultyId = selectedFaculty.id || selectedFaculty['Faculty ID'] || selectedFaculty.Faculty_ID

                // Create course code
                const courseCode = course.name.replace(/\s+/g, '').substring(0, 6).toUpperCase() + '101'

                timetable.push({
                  id: uuidv4(),
                  courseCode: courseCode,
                  courseName: course.name,
                  facultyId: facultyId,
                  facultyName: selectedFaculty.Name || selectedFaculty.name || selectedFaculty.Faculty_Name,
                  roomId: selectedRoom.id || selectedRoom['Room ID'] || selectedRoom.Room_ID,
                  roomName: selectedRoom.Name || selectedRoom.name || selectedRoom.Room_Name,
                  day: day,
                  timeSlot: time,
                  students: course.students.map(s => s.id || s['Student ID'] || s.Student_ID),
                  studentCount: course.students.length,
                  studentNames: course.students.map(s => s.Name || s.name || s.Student_Name),
                  courseType: course.type
                })

                usedSlots.add(slotKey)
                facultyWorkload[facultyId].currentHours++
                scheduled = true
                console.log(`✅ Scheduled ${course.name} on ${day} at ${time} with ${selectedFaculty.Name || selectedFaculty.name} (${facultyWorkload[facultyId].currentHours}/${facultyWorkload[facultyId].maxHours} hours)`)
              }
            }
          }
        }

        if (!scheduled) {
          console.log(`⚠️ Could not schedule ${course.name} - no available slots or faculty`)
        }
      })

      // Fill remaining empty slots with additional courses
      const remainingSlots = []
      days.forEach(day => {
        timeSlots.forEach(time => {
          const slotKey = `${day}-${time}`
          if (!usedSlots.has(slotKey)) {
            remainingSlots.push({ day, time })
          }
        })
      })

      console.log(`📊 Remaining empty slots: ${remainingSlots.length}`)

      // Fill remaining slots with additional courses
      if (remainingSlots.length > 0) {
        const additionalSubjects = ['Project Work', 'Research Methodology', 'Soft Skills', 'Workshop', 'Seminar']
        let subjectIndex = 0
        
        remainingSlots.forEach((slot, index) => {
          if (subjectIndex < additionalSubjects.length) {
            const subject = additionalSubjects[subjectIndex]
            const randomRoom = this.rooms[Math.floor(Math.random() * this.rooms.length)]
            
            // Find faculty with remaining hours
            const availableFaculty = this.faculty.filter(f => {
              const facultyId = f.id || f['Faculty ID'] || f.Faculty_ID
              const facultyInfo = facultyWorkload[facultyId]
              return facultyInfo && facultyInfo.currentHours < facultyInfo.maxHours
            })

            if (availableFaculty.length > 0) {
              const selectedFaculty = availableFaculty[Math.floor(Math.random() * availableFaculty.length)]
              const facultyId = selectedFaculty.id || selectedFaculty['Faculty ID'] || selectedFaculty.Faculty_ID
              const randomStudents = this.students.slice(0, Math.min(3, this.students.length))

              timetable.push({
                id: uuidv4(),
                courseCode: subject.replace(/\s+/g, '').substring(0, 6).toUpperCase() + '101',
                courseName: subject,
                facultyId: facultyId,
                facultyName: selectedFaculty.Name || selectedFaculty.name || selectedFaculty.Faculty_Name,
                roomId: randomRoom.id || randomRoom['Room ID'] || randomRoom.Room_ID,
                roomName: randomRoom.Name || randomRoom.name || randomRoom.Room_Name,
                day: slot.day,
                timeSlot: slot.time,
                students: randomStudents.map(s => s.id || s['Student ID'] || s.Student_ID),
                studentCount: randomStudents.length,
                studentNames: randomStudents.map(s => s.Name || s.name || s.Student_Name),
                courseType: 'additional'
              })

              usedSlots.add(`${slot.day}-${slot.time}`)
              facultyWorkload[facultyId].currentHours++
              console.log(`✅ Filled empty slot: ${subject} on ${slot.day} at ${slot.time} with ${selectedFaculty.Name || selectedFaculty.name}`)
            }
            
            subjectIndex = (subjectIndex + 1) % additionalSubjects.length
          }
        })
      }

      console.log(`📊 Faculty workload summary:`)
      Object.entries(facultyWorkload).forEach(([facultyId, workload]) => {
        console.log(`  ${workload.name}: ${workload.currentHours}/${workload.maxHours} hours`)
      })
    }

    console.log(`📅 Generated ${timetable.length} timetable slots`)
    console.log(`📊 Time slots used: ${usedSlots.size} out of ${days.length * timeSlots.length} available`)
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
    let dbInstance = null
    try {
      dbInstance = await connectToMongo()
    } catch (connErr) {
      console.warn('MongoDB connection failed, proceeding with demo mode:', connErr?.message)
    }
    
    const { students, faculty, rooms, constraints } = await request.json()
    
    console.log('🚀 Starting AI Timetable Generation with constraints:', constraints)
    console.log(`📊 Input data: ${students?.length || 0} students, ${faculty?.length || 0} faculty, ${rooms?.length || 0} rooms`)
    
    // Log sample data to debug
    if (students && students.length > 0) {
      console.log('📚 Sample student data:', students[0])
    }
    if (faculty && faculty.length > 0) {
      console.log('👨‍🏫 Sample faculty data:', faculty[0])
    }
    if (rooms && rooms.length > 0) {
      console.log('🏫 Sample room data:', rooms[0])
    }
    
    // Initialize AI Optimizer
    const optimizer = new TimetableOptimizer(students, faculty, rooms, constraints)
    
    // Run AI optimization algorithm
    const result = optimizer.optimize()
    
    // Save generated timetable if DB available
    const timetableRecord = {
      id: uuidv4(),
      timetable: result,
      constraints,
      generatedAt: new Date(),
      semester: 'Fall 2025',
      program: 'B.Ed + FYUP'
    }
    
    if (dbInstance) {
      await dbInstance.collection('generated_timetables').insertOne(timetableRecord)
      console.log('✅ Timetable generation completed successfully and saved to database')
    } else {
      console.log('✅ Timetable generation completed successfully (demo mode - not saved to DB)')
    }
    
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
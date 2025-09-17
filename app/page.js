'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Upload, Brain, Calendar, Settings, Users, BookOpen, Building2, FileSpreadsheet } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDropzone } from 'react-dropzone'
import { toast, Toaster } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [currentPage, setCurrentPage] = useState('login')
  const [loginData, setLoginData] = useState({ email: '', password: '' })
  const [uploading, setUploading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState({
    students: null,
    faculty: null,
    rooms: null
  })
  const [timetableData, setTimetableData] = useState(null)
  const [generationProgress, setGenerationProgress] = useState(0)
  const [constraints, setConstraints] = useState({
    preventFacultyClashes: true,
    ensureRoomCapacity: true,
    minBreakTime: 10,
    balanceWorkload: true,
    workloadLevel: 1,
    preferredGirls: 2,
    minimizeEmptyPeriods: true,
    maxConsecutiveFaculty: 3
  })

  // Check authentication status
  useEffect(() => {
    const token = localStorage.getItem('adminToken')
    if (token) {
      setIsAuthenticated(true)
      setCurrentPage('dashboard')
    }
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    console.log('Login form submitted with:', loginData)
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginData)
      })
      console.log('Login response status:', response.status)
      const result = await response.json()
      console.log('Login response data:', result)
      
      if (response.ok) {
        localStorage.setItem('adminToken', result.token)
        setIsAuthenticated(true)
        setCurrentPage('dashboard')
        console.log('Login successful, redirecting to dashboard')
        toast.success('Login successful!')
      } else {
        console.log('Login failed:', result.error)
        toast.error(result.error || 'Login failed')
      }
    } catch (error) {
      console.error('Login error:', error)
      toast.error('Login failed: ' + error.message)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('adminToken')
    setIsAuthenticated(false)
    setCurrentPage('login')
  }

  const handleFileUpload = async (files, type) => {
    if (!files.length) return
    
    setUploading(true)
    const formData = new FormData()
    formData.append('file', files[0])
    formData.append('type', type)

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })
      const result = await response.json()
      
      if (response.ok) {
        setUploadedFiles(prev => ({ ...prev, [type]: result.data }))
        toast.success(`${type} data uploaded successfully!`)
      } else {
        toast.error(result.error || 'Upload failed')
      }
    } catch (error) {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const generateTimetable = async () => {
    if (!uploadedFiles.students || !uploadedFiles.faculty || !uploadedFiles.rooms) {
      toast.error('Please upload all required files first')
      return
    }

    setGenerating(true)
    setGenerationProgress(0)

    // Simulate progress
    const progressInterval = setInterval(() => {
      setGenerationProgress(prev => {
        if (prev >= 90) return prev
        return prev + Math.random() * 10
      })
    }, 500)

    try {
      const response = await fetch('/api/generate-timetable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          students: uploadedFiles.students,
          faculty: uploadedFiles.faculty,
          rooms: uploadedFiles.rooms,
          constraints
        })
      })
      const result = await response.json()
      
      clearInterval(progressInterval)
      setGenerationProgress(100)
      
      if (response.ok) {
        setTimetableData(result.timetable)
        toast.success('Timetable generated successfully!')
        setCurrentPage('view-timetable')
      } else {
        toast.error(result.error || 'Generation failed')
      }
    } catch (error) {
      clearInterval(progressInterval)
      toast.error('Generation failed')
    } finally {
      setGenerating(false)
      setTimeout(() => setGenerationProgress(0), 1000)
    }
  }

  // File dropzone components
  const FileUploadZone = ({ title, description, expectedColumns, onUpload, uploaded, type }) => {
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
      onDrop: (files) => onUpload(files, type),
      accept: {
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
        'application/vnd.ms-excel': ['.xls'],
        'text/csv': ['.csv']
      },
      multiple: false
    })

    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
              ${isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'}
              ${uploaded ? 'border-green-500 bg-green-50' : ''}
            `}
          >
            <input {...getInputProps()} />
            <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            {uploaded ? (
              <div>
                <p className="text-green-600 font-medium">✓ File uploaded successfully</p>
                <Badge variant="success" className="mt-2">
                  {uploaded.length} records loaded
                </Badge>
              </div>
            ) : (
              <div>
                <p className="text-lg font-medium mb-2">
                  {isDragActive ? 'Drop the file here' : 'Drop Excel file here or click to browse'}
                </p>
                <Button variant="outline" disabled={uploading}>
                  Choose File
                </Button>
              </div>
            )}
          </div>
          <div className="mt-4">
            <Label className="text-sm font-medium">Expected columns:</Label>
            <div className="flex flex-wrap gap-1 mt-2">
              {expectedColumns.map(col => (
                <Badge key={col} variant="secondary" className="text-xs">
                  {col}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
        <Toaster />
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Brain className="h-8 w-8 text-blue-600" />
              <span className="text-2xl font-bold text-blue-600">TIMETABLE AI</span>
            </div>
            <CardTitle className="text-2xl">Intelligent Timetable Optimization System</CardTitle>
            <CardDescription>Administrator Login</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@example.com"
                  value={loginData.email}
                  onChange={(e) => setLoginData(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter password"
                  value={loginData.password}
                  onChange={(e) => setLoginData(prev => ({ ...prev, password: e.target.value }))}
                  required
                />
              </div>
              <Button type="submit" className="w-full">
                Login
              </Button>
              <div className="text-center">
                <Button variant="link" className="text-sm">
                  Forgot Password?
                </Button>
              </div>
            </form>
          </CardContent>
          <div className="text-center pb-4">
            <p className="text-xs text-muted-foreground">© 2024 Smart Solutions</p>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster />
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-64 bg-slate-900 text-white p-4">
        <div className="flex items-center gap-2 mb-8">
          <Brain className="h-8 w-8 text-blue-400" />
          <span className="text-xl font-bold">TIMETABLE AI</span>
        </div>
        
        <nav className="space-y-2">
          <Button
            variant={currentPage === 'dashboard' ? 'secondary' : 'ghost'}
            className="w-full justify-start"
            onClick={() => setCurrentPage('dashboard')}
          >
            <Calendar className="h-4 w-4 mr-2" />
            Dashboard
          </Button>
          <Button
            variant={currentPage === 'data-management' ? 'secondary' : 'ghost'}
            className="w-full justify-start"
            onClick={() => setCurrentPage('data-management')}
          >
            <Users className="h-4 w-4 mr-2" />
            Data Management
          </Button>
          <Button
            variant={currentPage === 'generate' ? 'secondary' : 'ghost'}
            className="w-full justify-start"
            onClick={() => setCurrentPage('generate')}
          >
            <Brain className="h-4 w-4 mr-2" />
            Timetable Generation
          </Button>
          <Button
            variant={currentPage === 'view-timetable' ? 'secondary' : 'ghost'}
            className="w-full justify-start"
            onClick={() => setCurrentPage('view-timetable')}
          >
            <Calendar className="h-4 w-4 mr-2" />
            View Timetables
          </Button>
          <Button
            variant={currentPage === 'settings' ? 'secondary' : 'ghost'}
            className="w-full justify-start"
            onClick={() => setCurrentPage('settings')}
          >
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
        </nav>

        <div className="absolute bottom-4 w-48">
          <Button variant="outline" onClick={handleLogout} className="w-full">
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-6">
        {currentPage === 'dashboard' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold">Welcome, Dr. Sharma!</h1>
                <p className="text-muted-foreground">Wednesday Eey Dire torix</p>
              </div>
              <div className="flex items-center gap-4">
                <Button>Generate Timetable for Fall 2025</Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button 
                    className="w-full mb-2"
                    onClick={() => setCurrentPage('generate')}
                  >
                    Generate Timetable for Fall 2025
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Key Metrics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold">145/150</div>
                    <p className="text-sm text-muted-foreground">Faculty Configured</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold">60/60</div>
                    <p className="text-sm text-muted-foreground">Rooms Configured</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Notifications</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 text-orange-600">
                    <div className="w-2 h-2 bg-orange-600 rounded-full"></div>
                    <span className="text-sm">Input required for new B.Ed curriculum</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="text-sm">
                    <div className="font-medium">Eeri Adams</div>
                    <div className="text-muted-foreground">Dismissed 8:19 40</div>
                  </div>
                  <div className="text-sm">
                    <div className="font-medium">Tora Configured</div>
                    <div className="text-muted-foreground">19:35 Au</div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Data Management Upload Section */}
            <Card>
              <CardHeader>
                <CardTitle>Data Management</CardTitle>
                <CardDescription>Upload Excel files to configure your timetable data</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FileUploadZone
                    title="Students & Electives"
                    description="Upload Excel file with student data and elective subjects"
                    expectedColumns={['Student ID', 'Name', 'Class', 'Section', 'Electives']}
                    onUpload={handleFileUpload}
                    uploaded={uploadedFiles.students}
                    type="students"
                  />
                  <FileUploadZone
                    title="Faculty & Subjects"
                    description="Upload Excel file with faculty data, subjects, and availability"
                    expectedColumns={['Faculty ID', 'Name', 'Subjects', 'Availability', 'Max Hours']}
                    onUpload={handleFileUpload}
                    uploaded={uploadedFiles.faculty}
                    type="faculty"
                  />
                  <FileUploadZone
                    title="Classrooms & Labs"
                    description="Upload Excel file with classroom and lab data with capacity"
                    expectedColumns={['Room ID', 'Name', 'Type', 'Capacity', 'Equipment']}
                    onUpload={handleFileUpload}
                    uploaded={uploadedFiles.rooms}
                    type="rooms"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {currentPage === 'generate' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold">Generate Timetable</h1>
              <p className="text-muted-foreground">Configure AI optimization parameters and generate conflict-free timetables</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Academic Period</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Select Academic Year</Label>
                    <Select defaultValue="fall-2025">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fall-2025">Fall 2025</SelectItem>
                        <SelectItem value="spring-2025">Spring 2025</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Select Semester</Label>
                    <Select defaultValue="bed-fyup">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bed-fyup">B.Ed + FYUP</SelectItem>
                        <SelectItem value="med">M.Ed</SelectItem>
                        <SelectItem value="itep">ITEP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>AI Constraints & Preferences</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Prevent all faculty clashes</Label>
                    <Switch 
                      checked={constraints.preventFacultyClashes}
                      onCheckedChange={(checked) => setConstraints(prev => ({ ...prev, preventFacultyClashes: checked }))}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label>Ensure room capacity respected</Label>
                    <Switch 
                      checked={constraints.ensureRoomCapacity}
                      onCheckedChange={(checked) => setConstraints(prev => ({ ...prev, ensureRoomCapacity: checked }))}
                    />
                  </div>
                  <div>
                    <Label>Minimum break time between (minutes): {constraints.minBreakTime}</Label>
                    <Slider
                      value={[constraints.minBreakTime]}
                      onValueChange={([value]) => setConstraints(prev => ({ ...prev, minBreakTime: value }))}
                      max={60}
                      min={5}
                      step={5}
                      className="mt-2"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Soft Constraints</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Faculty Workload Balancing</Label>
                    <Switch 
                      checked={constraints.balanceWorkload}
                      onCheckedChange={(checked) => setConstraints(prev => ({ ...prev, balanceWorkload: checked }))}
                    />
                  </div>
                  <div>
                    <Label>Workload Level: {constraints.workloadLevel}</Label>
                    <Slider
                      value={[constraints.workloadLevel]}
                      onValueChange={([value]) => setConstraints(prev => ({ ...prev, workloadLevel: value }))}
                      max={5}
                      min={1}
                      step={1}
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label>Preferred Girls1 as lang: {constraints.preferredGirls}</Label>
                    <Slider
                      value={[constraints.preferredGirls]}
                      onValueChange={([value]) => setConstraints(prev => ({ ...prev, preferredGirls: value }))}
                      max={5}
                      min={1}
                      step={1}
                      className="mt-2"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Advanced Preferences</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Yes/Mixed Teaching Days</Label>
                    <Switch />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label>Minimize empty periods for students</Label>
                    <Switch 
                      checked={constraints.minimizeEmptyPeriods}
                      onCheckedChange={(checked) => setConstraints(prev => ({ ...prev, minimizeEmptyPeriods: checked }))}
                    />
                  </div>
                  <div>
                    <Label>Max consecutive faculty: {constraints.maxConsecutiveFaculty}</Label>
                    <Slider
                      value={[constraints.maxConsecutiveFaculty]}
                      onValueChange={([value]) => setConstraints(prev => ({ ...prev, maxConsecutiveFaculty: value }))}
                      max={6}
                      min={1}
                      step={1}
                      className="mt-2"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            {generating && (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <Brain className="h-6 w-6 animate-pulse text-blue-600" />
                    <div className="flex-1">
                      <p className="font-medium">Generating timetable... This may take a few minutes.</p>
                      <Progress value={generationProgress} className="mt-2" />
                      <p className="text-sm text-muted-foreground mt-1">
                        AI Brain processing constraints and optimizing schedule...
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="flex gap-4">
              <Button onClick={generateTimetable} disabled={generating} className="flex-1">
                {generating ? 'Generating...' : 'Generate Timetable'}
              </Button>
              <Button variant="outline">Save Draft</Button>
              <Button variant="outline">Reset Parameters</Button>
            </div>
          </div>
        )}

        {currentPage === 'view-timetable' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold">View & Manage Timetables</h1>
              </div>
              <div className="flex gap-2">
                <Button variant="outline">Export to PDF</Button>
                <Button variant="outline">Export to Excel</Button>
                <Button>Publish Timetable</Button>
              </div>
            </div>

            <div className="flex gap-4">
              <Select defaultValue="fall-2025">
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fall-2025">Fall 2025</SelectItem>
                </SelectContent>
              </Select>
              <Select defaultValue="bed-fyup">
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bed-fyup">B.Ed + FYUP</SelectItem>
                </SelectContent>
              </Select>
              <div className="ml-auto">
                <Badge variant="success">✓ No conflicts detected</Badge>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="grid grid-cols-8 border-b">
                  <div className="p-4 font-medium">Time</div>
                  <div className="p-4 font-medium border-l">Monday</div>
                  <div className="p-4 font-medium border-l">Tuesday</div>
                  <div className="p-4 font-medium border-l">Wednesday</div>
                  <div className="p-4 font-medium border-l">Thursday</div>
                  <div className="p-4 font-medium border-l">Friday</div>
                  <div className="p-4 font-medium border-l">Saturday</div>
                  <div className="p-4 font-medium border-l">Sunday</div>
                </div>
                
                {/* Sample timetable data */}
                {[
                  { time: '9:00 AM', slots: ['BENG101 - English Lit. (Prof. Rao, Room 301)', 'BENG101 - English Lit. (Dr. Sharma, Room 30)', '', '', '', '', ''] },
                  { time: '10:00 AM', slots: ['', 'SEC201 Public Speaking (Prof. Kub 4)', '', '', '', '', ''] },
                  { time: '11:00 AM', slots: ['FYUP Practaurs 1 Room 301', '', '', '', '', '', ''] },
                  { time: '12:00 PM', slots: ['Skill Bill', '', '', '', '', '', ''] },
                  { time: '1:00 PM', slots: ['SEC201 Public Speaking Prof Khn 2', '', '', '', '', '', ''] },
                  { time: '2:00 PM', slots: ['', 'B.Ed Practicum - School Visit (Group A)', '', '', '', '', ''] },
                  { time: '3:00 PM', slots: ['B.Ed Practicum - (Group A)', '', '', '', '', '', ''] }
                ].map((row, i) => (
                  <div key={i} className="grid grid-cols-8 border-b">
                    <div className="p-4 bg-muted/30 font-medium">{row.time}</div>
                    {row.slots.map((slot, j) => (
                      <div key={j} className="p-2 border-l min-h-16">
                        {slot && (
                          <div className={`p-2 rounded text-xs font-medium ${
                            slot.includes('BENG101') ? 'bg-blue-100 text-blue-800' :
                            slot.includes('SEC201') ? 'bg-green-100 text-green-800' :
                            slot.includes('FYUP') ? 'bg-purple-100 text-purple-800' :
                            slot.includes('Skill') ? 'bg-orange-100 text-orange-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {slot}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="flex justify-between items-center">
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-blue-100 rounded"></div>
                  <span className="text-sm">B.Ed Core</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-100 rounded"></div>
                  <span className="text-sm">B.Ed Core</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-purple-100 rounded"></div>
                  <span className="text-sm">Skill-Based</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-orange-100 rounded"></div>
                  <span className="text-sm">Legend</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm">Page 1 of 5</span>
                <Button variant="outline" size="sm">Previous</Button>
                <Button variant="outline" size="sm">Next</Button>
              </div>
            </div>
          </div>
        )}

        {currentPage === 'data-management' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold">Data Management</h1>
              <p className="text-muted-foreground">Upload and manage your academic data</p>
            </div>

            <Tabs defaultValue="courses" className="space-y-4">
              <TabsList>
                <TabsTrigger value="courses">Courses</TabsTrigger>
                <TabsTrigger value="faculty">Faculty</TabsTrigger>
                <TabsTrigger value="students">Students</TabsTrigger>
                <TabsTrigger value="rooms">Rooms</TabsTrigger>
              </TabsList>

              <TabsContent value="courses">
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <CardTitle>Manage Courses</CardTitle>
                      <Button>
                        <BookOpen className="h-4 w-4 mr-2" />
                        Add New Course
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <Input placeholder="Search courses..." />
                      <div className="space-y-2">
                        {[
                          { code: 'BENG101', name: 'English Literature I', credits: 4, type: 'Major', theory: 1, practical: '-' },
                          { code: 'CSL305', name: 'Machine Learning', credits: 5, type: 'Humanities', theory: 1, practical: '-' },
                          { code: 'CSL305', name: '', credits: 5, type: 'Computer Science', theory: 2, practical: '-' },
                          { code: '', name: '', credits: '', type: 'Skill', theory: 2, practical: '-' },
                          { code: 'CSL305', name: '', credits: 5, type: 'Computer Science', theory: 3, practical: '-' }
                        ].map((course, i) => (
                          <div key={i} className="grid grid-cols-8 gap-4 p-4 border rounded">
                            <div className="font-medium">{course.code}</div>
                            <div>{course.name}</div>
                            <div>{course.credits}</div>
                            <div>{course.type}</div>
                            <div>{course.theory}</div>
                            <div>{course.practical}</div>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline">Edit</Button>
                              <Button size="sm" variant="outline">Delete</Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </div>
  )
}
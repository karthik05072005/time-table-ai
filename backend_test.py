#!/usr/bin/env python3
"""
Comprehensive Backend Testing for AI-Based Timetable Generation System
Tests all API endpoints with focus on AI optimization engine
"""

import requests
import json
import io
from datetime import datetime

# Get base URL from environment
BASE_URL = "http://localhost:3000/api"

class TimetableBackendTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.auth_token = None
        self.test_results = []
        
    def log_test(self, test_name, success, message, details=None):
        """Log test results"""
        result = {
            'test': test_name,
            'success': success,
            'message': message,
            'timestamp': datetime.now().isoformat(),
            'details': details
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name} - {message}")
        if details:
            print(f"   Details: {details}")
    
    def test_authentication(self):
        """Test authentication system - CRITICAL TEST"""
        try:
            # Test login with any credentials (system creates default admin)
            login_data = {
                "email": "admin@timetable.ai",
                "password": "admin123"
            }
            
            response = requests.post(f"{self.base_url}/auth/login", json=login_data)
            
            if response.status_code == 200:
                data = response.json()
                if 'token' in data and 'user' in data:
                    self.auth_token = data['token']
                    user_info = data['user']
                    self.log_test("Authentication", True, 
                                f"Login successful for {user_info.get('name', 'Unknown')} ({user_info.get('role', 'Unknown')})",
                                f"Token received, User ID: {user_info.get('id')}")
                    return True
                else:
                    self.log_test("Authentication", False, f"Missing token or user in response: {data}")
                    return False
            else:
                self.log_test("Authentication", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Authentication", False, f"Authentication error: {str(e)}")
            return False
    
    def create_test_csv_file(self, data_type):
        """Create test CSV data for different types"""
        if data_type == "students":
            csv_content = "Student ID,Name,Class,Section,Electives\n"
            csv_content += "S001,John Doe,B.Ed,A,English Literature;Public Speaking\n"
            csv_content += "S002,Jane Smith,B.Ed,A,Mathematics;Science\n"
            csv_content += "S003,Mike Johnson,B.Ed,B,History;Geography\n"
            return csv_content
        elif data_type == "faculty":
            csv_content = "Faculty ID,Name,Subjects,Availability,Max Hours\n"
            csv_content += "F001,Dr. Smith,English Literature;General,Mon-Fri,20\n"
            csv_content += "F002,Prof. Johnson,Mathematics;Science,Mon-Fri,18\n"
            csv_content += "F003,Dr. Brown,History;Geography,Mon-Fri,22\n"
            return csv_content
        elif data_type == "rooms":
            csv_content = "Room ID,Name,Type,Capacity,Equipment\n"
            csv_content += "R001,Room 301,Classroom,30,Projector\n"
            csv_content += "R002,Room 302,Lab,25,Computers\n"
            csv_content += "R003,Room 303,Classroom,35,Smart Board\n"
            return csv_content
        return ""
    
    def test_file_upload(self):
        """Test file upload system with Excel parsing"""
        try:
            # Test uploading students data
            csv_content = self.create_test_csv_file("students")
            
            files = {
                'file': ('students.csv', csv_content, 'text/csv'),
                'type': (None, 'students')
            }
            
            response = requests.post(f"{self.base_url}/upload", files=files)
            
            if response.status_code == 200:
                data = response.json()
                if 'message' in data and 'count' in data:
                    self.log_test("File Upload - Students", True, 
                                f"Students data uploaded successfully: {data['count']} records",
                                f"Message: {data['message']}")
                    
                    # Test faculty upload
                    csv_content = self.create_test_csv_file("faculty")
                    files = {
                        'file': ('faculty.csv', csv_content, 'text/csv'),
                        'type': (None, 'faculty')
                    }
                    
                    response = requests.post(f"{self.base_url}/upload", files=files)
                    if response.status_code == 200:
                        self.log_test("File Upload - Faculty", True, "Faculty data uploaded successfully")
                        
                        # Test rooms upload
                        csv_content = self.create_test_csv_file("rooms")
                        files = {
                            'file': ('rooms.csv', csv_content, 'text/csv'),
                            'type': (None, 'rooms')
                        }
                        
                        response = requests.post(f"{self.base_url}/upload", files=files)
                        if response.status_code == 200:
                            self.log_test("File Upload - Rooms", True, "Rooms data uploaded successfully")
                            return True
                        else:
                            self.log_test("File Upload - Rooms", False, f"Rooms upload failed: {response.text}")
                            return False
                    else:
                        self.log_test("File Upload - Faculty", False, f"Faculty upload failed: {response.text}")
                        return False
                else:
                    self.log_test("File Upload - Students", False, f"Unexpected response format: {data}")
                    return False
            else:
                self.log_test("File Upload - Students", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("File Upload System", False, f"Upload error: {str(e)}")
            return False
    
    def test_data_retrieval(self):
        """Test data retrieval API"""
        try:
            # Test retrieving students data
            response = requests.get(f"{self.base_url}/data?type=students")
            if response.status_code == 200:
                students = response.json()
                if isinstance(students, list) and len(students) > 0:
                    self.log_test("Data Retrieval - Students", True, 
                                f"Retrieved {len(students)} student records")
                    
                    # Test faculty data
                    response = requests.get(f"{self.base_url}/data?type=faculty")
                    if response.status_code == 200:
                        faculty = response.json()
                        self.log_test("Data Retrieval - Faculty", True, 
                                    f"Retrieved {len(faculty)} faculty records")
                        
                        # Test rooms data
                        response = requests.get(f"{self.base_url}/data?type=rooms")
                        if response.status_code == 200:
                            rooms = response.json()
                            self.log_test("Data Retrieval - Rooms", True, 
                                        f"Retrieved {len(rooms)} room records")
                            return True
                        else:
                            self.log_test("Data Retrieval - Rooms", False, f"Failed to retrieve rooms: {response.text}")
                            return False
                    else:
                        self.log_test("Data Retrieval - Faculty", False, f"Failed to retrieve faculty: {response.text}")
                        return False
                else:
                    self.log_test("Data Retrieval - Students", False, "No student data found or invalid format")
                    return False
            else:
                self.log_test("Data Retrieval - Students", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Data Retrieval API", False, f"Data retrieval error: {str(e)}")
            return False
    
    def test_ai_timetable_generation(self):
        """Test AI Timetable Generation Engine - MOST CRITICAL TEST"""
        try:
            # Prepare test data for AI optimization
            students = [
                {"id": "S001", "name": "John Doe", "class": "B.Ed", "section": "A", "electives": ["English Literature", "Public Speaking"]},
                {"id": "S002", "name": "Jane Smith", "class": "B.Ed", "section": "A", "electives": ["Mathematics", "Science"]},
                {"id": "S003", "name": "Mike Johnson", "class": "B.Ed", "section": "B", "electives": ["History", "Geography"]}
            ]
            
            faculty = [
                {"id": "F001", "name": "Dr. Smith", "subjects": ["English Literature", "General"], "maxHours": 20},
                {"id": "F002", "name": "Prof. Johnson", "subjects": ["Mathematics", "Science"], "maxHours": 18},
                {"id": "F003", "name": "Dr. Brown", "subjects": ["History", "Geography"], "maxHours": 22}
            ]
            
            rooms = [
                {"id": "R001", "name": "Room 301", "type": "Classroom", "capacity": 30},
                {"id": "R002", "name": "Room 302", "type": "Lab", "capacity": 25},
                {"id": "R003", "name": "Room 303", "type": "Classroom", "capacity": 35}
            ]
            
            constraints = {
                "ensureRoomCapacity": True,
                "balanceWorkload": True,
                "avoidConflicts": True
            }
            
            generation_data = {
                "students": students,
                "faculty": faculty,
                "rooms": rooms,
                "constraints": constraints
            }
            
            print("🤖 Starting AI Timetable Generation Test...")
            response = requests.post(f"{self.base_url}/generate-timetable", json=generation_data)
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'timetable' in data:
                    timetable = data['timetable']
                    
                    # Validate AI optimization results
                    schedule = timetable.get('schedule', {})
                    conflicts = timetable.get('conflicts', [])
                    summary = timetable.get('summary', {})
                    
                    # Test AI Rules Implementation
                    self.validate_ai_rules(schedule, conflicts, summary)
                    
                    self.log_test("AI Timetable Generation", True, 
                                f"Timetable generated successfully with {summary.get('totalSlots', 0)} slots",
                                f"Conflicts: {len(conflicts)}, Optimization Score: {summary.get('optimizationScore', 0)}%")
                    return True
                else:
                    self.log_test("AI Timetable Generation", False, f"Invalid response format: {data}")
                    return False
            else:
                self.log_test("AI Timetable Generation", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("AI Timetable Generation", False, f"AI generation error: {str(e)}")
            return False
    
    def validate_ai_rules(self, schedule, conflicts, summary):
        """Validate the 4 core AI optimization rules"""
        print("\n🧠 Validating AI Optimization Rules:")
        
        # Rule 1: Student conflict detection
        student_conflicts = [c for c in conflicts if c.get('type') == 'student_clash']
        if len(student_conflicts) == 0:
            self.log_test("AI Rule 1 - Student Conflicts", True, "No student scheduling conflicts detected")
        else:
            self.log_test("AI Rule 1 - Student Conflicts", False, f"Found {len(student_conflicts)} student conflicts")
        
        # Rule 2: Faculty conflict detection
        faculty_conflicts = [c for c in conflicts if c.get('type') == 'faculty_clash']
        if len(faculty_conflicts) == 0:
            self.log_test("AI Rule 2 - Faculty Conflicts", True, "No faculty scheduling conflicts detected")
        else:
            self.log_test("AI Rule 2 - Faculty Conflicts", False, f"Found {len(faculty_conflicts)} faculty conflicts")
        
        # Rule 3: Room conflict detection
        room_conflicts = [c for c in conflicts if c.get('type') == 'room_clash']
        if len(room_conflicts) == 0:
            self.log_test("AI Rule 3 - Room Conflicts", True, "No room scheduling conflicts detected")
        else:
            self.log_test("AI Rule 3 - Room Conflicts", False, f"Found {len(room_conflicts)} room conflicts")
        
        # Rule 4: Workload balance (check optimization score)
        optimization_score = summary.get('optimizationScore', 0)
        if optimization_score >= 80:
            self.log_test("AI Rule 4 - Workload Balance", True, f"Good workload balance achieved (Score: {optimization_score}%)")
        elif optimization_score >= 60:
            self.log_test("AI Rule 4 - Workload Balance", True, f"Acceptable workload balance (Score: {optimization_score}%)")
        else:
            self.log_test("AI Rule 4 - Workload Balance", False, f"Poor workload balance (Score: {optimization_score}%)")
        
        # Overall AI performance
        total_conflicts = len(conflicts)
        if total_conflicts == 0:
            self.log_test("AI Optimization Overall", True, "Perfect AI optimization - No conflicts detected!")
        elif total_conflicts <= 2:
            self.log_test("AI Optimization Overall", True, f"Good AI optimization - Only {total_conflicts} minor conflicts")
        else:
            self.log_test("AI Optimization Overall", False, f"AI optimization needs improvement - {total_conflicts} conflicts found")
    
    def test_timetable_retrieval(self):
        """Test timetable retrieval API"""
        try:
            response = requests.get(f"{self.base_url}/timetables")
            if response.status_code == 200:
                timetables = response.json()
                if isinstance(timetables, list):
                    self.log_test("Timetable Retrieval", True, 
                                f"Retrieved {len(timetables)} generated timetables")
                    
                    # Check if our generated timetable is saved
                    if len(timetables) > 0:
                        latest = timetables[0]
                        if 'timetable' in latest and 'generatedAt' in latest:
                            self.log_test("Timetable Persistence", True, 
                                        f"Timetables are properly saved with metadata")
                        else:
                            self.log_test("Timetable Persistence", False, 
                                        "Timetable data structure is incomplete")
                    return True
                else:
                    self.log_test("Timetable Retrieval", False, "Invalid response format")
                    return False
            else:
                self.log_test("Timetable Retrieval", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Timetable Retrieval", False, f"Retrieval error: {str(e)}")
            return False
    
    def run_comprehensive_tests(self):
        """Run all backend tests in sequence"""
        print("🚀 Starting Comprehensive Backend Testing for AI-Based Timetable Generation System")
        print(f"🌐 Testing against: {self.base_url}")
        print("=" * 80)
        
        # Test sequence
        tests = [
            ("Authentication System", self.test_authentication),
            ("File Upload System", self.test_file_upload),
            ("Data Retrieval API", self.test_data_retrieval),
            ("AI Timetable Generation Engine", self.test_ai_timetable_generation),
            ("Timetable Retrieval API", self.test_timetable_retrieval)
        ]
        
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            print(f"\n📋 Running: {test_name}")
            print("-" * 40)
            if test_func():
                passed += 1
        
        # Summary
        print("\n" + "=" * 80)
        print("🏁 TESTING SUMMARY")
        print("=" * 80)
        print(f"✅ Passed: {passed}/{total} tests")
        print(f"❌ Failed: {total - passed}/{total} tests")
        
        if passed == total:
            print("🎉 ALL TESTS PASSED! AI-Based Timetable Generation System is working perfectly!")
        else:
            print("⚠️  Some tests failed. Check the detailed results above.")
        
        return passed == total

if __name__ == "__main__":
    tester = TimetableBackendTester()
    success = tester.run_comprehensive_tests()
    
    if success:
        print("\n✅ Backend testing completed successfully!")
    else:
        print("\n❌ Backend testing completed with failures!")
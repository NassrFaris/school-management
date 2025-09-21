import React, { useState, useEffect, useContext } from 'react';
import { Search } from 'lucide-react';
import ReportModal from './ReportModal';
import { NotificationContext } from './NotificationProvider';

const ReportManager = () => {
    const [classes, setClasses] = useState([]);
    const [divisions, setDivisions] = useState([]);
    const [students, setStudents] = useState([]);
    
    const [selectedClass, setSelectedClass] = useState('');
    const [selectedDivision, setSelectedDivision] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedStudent, setSelectedStudent] = useState(null);
    const { addNotification } = useContext(NotificationContext);


    useEffect(() => {
        const fetchClasses = async () => {
            try {
                const res = await window.api.db.all('SELECT * FROM Classes ORDER BY name');
                setClasses(res);
            } catch (error) {
                addNotification('فشل في تحميل الصفوف', 'error');
            }
        };
        fetchClasses();
    }, [addNotification]);

    useEffect(() => {
        const fetchDivisions = async () => {
            if (selectedClass) {
                try {
                    const res = await window.api.db.all('SELECT * FROM Divisions WHERE classId = ? ORDER BY name', [selectedClass]);
                    setDivisions(res);
                } catch (error) {
                    addNotification('فشل في تحميل الشعب', 'error');
                }
                setSelectedDivision('');
                setStudents([]);
            } else {
                setDivisions([]);
                setStudents([]);
            }
        };
        fetchDivisions();
    }, [selectedClass, addNotification]);

    useEffect(() => {
        const fetchStudents = async () => {
            if (selectedDivision) {
                 try {
                    const res = await window.api.db.all('SELECT * FROM Students WHERE divisionId = ? ORDER BY name', [selectedDivision]);
                    setStudents(res);
                 } catch(error) {
                    addNotification('فشل في تحميل الطلاب', 'error');
                 }
            } else {
                setStudents([]);
            }
        };
        fetchStudents();
    }, [selectedDivision, addNotification]);

    const filteredStudents = students.filter(student =>
        student.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="bg-white p-8 rounded-xl shadow-lg h-full flex flex-col animate-fade-in-up">
            <h2 className="text-3xl font-bold mb-6 text-gray-700">التقارير والنتائج</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 p-4 bg-gray-50 rounded-lg border">
                <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">اختر الصف</label>
                    <select value={selectedClass} onChange={e => setSelectedClass(e.target.value)} className="w-full p-2.5 border border-gray-300 bg-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition">
                        <option value="">-- اختر --</option>
                        {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">اختر الشعبة</label>
                    <select value={selectedDivision} onChange={e => setSelectedDivision(e.target.value)} className="w-full p-2.5 border border-gray-300 bg-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition" disabled={!selectedClass}>
                        <option value="">-- اختر --</option>
                        {divisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                </div>
            </div>

            {selectedDivision ? (
                <div className="flex-grow overflow-hidden flex flex-col">
                    <div className="mb-4 relative">
                        <input
                            type="text"
                            placeholder="ابحث عن طالب..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full p-2.5 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                        />
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                    </div>
                     <div className="overflow-auto border rounded-lg">
                        <ul className="divide-y divide-gray-200">
                            {filteredStudents.length > 0 ? filteredStudents.map(student => (
                                <li key={student.id} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors">
                                    <span className="font-medium text-gray-800">{student.name}</span>
                                    <button onClick={() => setSelectedStudent(student)} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm flex items-center shadow-sm transition-colors">
                                        عرض النتيجة
                                    </button>
                                </li>
                            )) : (
                                <li className="p-4 text-center text-gray-500">لا يوجد طلاب في هذه الشعبة.</li>
                            )}
                        </ul>
                    </div>
                </div>
            ) : (
                 <div className="flex-grow flex items-center justify-center text-center text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed">
                    <p>يرجى اختيار الصف والشعبة لعرض قائمة الطلاب.</p>
                </div>
            )}
             {selectedStudent && (
                <ReportModal student={selectedStudent} classId={selectedClass} onClose={() => setSelectedStudent(null)} />
            )}
        </div>
    );
};

export default ReportManager;


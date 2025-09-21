import React, { useState, useEffect, useCallback, useContext, memo, useMemo } from 'react';
import { NotificationContext } from './NotificationProvider';

// Memoized Grade Input Row
const GradeRow = memo(({ student, onGradeChange }) => {
    const annualPursuit = useMemo(() => {
        const first = parseFloat(student.firstSemExam) || 0;
        const mid = parseFloat(student.midYearExam) || 0;
        const second = parseFloat(student.secondSemExam) || 0;
        return ((first + mid + second) / 3);
    }, [student.firstSemExam, student.midYearExam, student.secondSemExam]);

    const isExempt = annualPursuit >= 90;

    return (
        <tr className="hover:bg-gray-50">
            <td className="py-2 px-4 whitespace-nowrap font-medium">{student.name}</td>
            {['firstSemExam', 'midYearExam', 'secondSemExam'].map(field => (
                <td key={field} className="py-2 px-4">
                    <input type="text" value={student[field]} onChange={e => onGradeChange(student.id, field, e.target.value)} className="w-24 mx-auto p-2 border border-gray-300 rounded-md text-center"/>
                </td>
            ))}
            <td className="py-2 px-4 text-center font-bold text-blue-600">
                {annualPursuit.toFixed(2)}
            </td>
            <td className="py-2 px-4">
                {isExempt ? (
                    <div className="w-24 mx-auto p-2 text-center text-green-600 font-bold">معفى</div>
                ) : (
                    <input type="text" value={student.finalExam} onChange={e => onGradeChange(student.id, 'finalExam', e.target.value)} className="w-24 mx-auto p-2 border border-gray-300 rounded-md text-center"/>
                )}
            </td>
            <td className="py-2 px-4">
                <input type="text" value={student.supplementaryExam} onChange={e => onGradeChange(student.id, 'supplementaryExam', e.target.value)} className="w-24 mx-auto p-2 border border-gray-300 rounded-md text-center"/>
            </td>
        </tr>
    );
});


const GradeManager = () => {
    const [classes, setClasses] = useState([]);
    const [divisions, setDivisions] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [students, setStudents] = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [selectedDivision, setSelectedDivision] = useState('');
    const [selectedSubject, setSelectedSubject] = useState('');
    const { addNotification } = useContext(NotificationContext);

    useEffect(() => {
        const fetchClasses = async () => { setClasses(await window.api.db.all('SELECT * FROM Classes ORDER BY name')); };
        fetchClasses();
    }, []);

    useEffect(() => {
        const fetchRelatedData = async () => {
            if (selectedClass) {
                const [divRes, subRes] = await Promise.all([
                    window.api.db.all('SELECT * FROM Divisions WHERE classId = ? ORDER BY name', [selectedClass]),
                    window.api.db.all('SELECT * FROM Subjects WHERE classId = ? ORDER BY name', [selectedClass])
                ]);
                setDivisions(divRes); setSubjects(subRes);
                setSelectedDivision(''); setSelectedSubject(''); setStudents([]);
            } else { setDivisions([]); setSubjects([]); setStudents([]); }
        };
        fetchRelatedData();
    }, [selectedClass]);
    
    useEffect(() => {
        const fetchStudentsAndGrades = async () => {
            if (selectedDivision && selectedSubject) {
                const studentRes = await window.api.db.all('SELECT * FROM Students WHERE divisionId = ? ORDER BY name', [selectedDivision]);
                const gradeRes = await window.api.db.all('SELECT * FROM Grades WHERE subjectId = ? AND studentId IN (SELECT id FROM Students WHERE divisionId = ?)', [selectedSubject, selectedDivision]);
                const gradesMap = gradeRes.reduce((acc, g) => ({ ...acc, [g.studentId]: g }), {});
                const studentWithGrades = studentRes.map(s => ({
                    id: s.id, name: s.name,
                    firstSemExam: gradesMap[s.id]?.firstSemExam?.toString() ?? '',
                    midYearExam: gradesMap[s.id]?.midYearExam?.toString() ?? '',
                    secondSemExam: gradesMap[s.id]?.secondSemExam?.toString() ?? '',
                    finalExam: gradesMap[s.id]?.finalExam?.toString() ?? '',
                    supplementaryExam: gradesMap[s.id]?.supplementaryExam?.toString() ?? '',
                }));
                setStudents(studentWithGrades);
            } else { setStudents([]); }
        };
        fetchStudentsAndGrades();
    }, [selectedDivision, selectedSubject]);

    const handleGradeChange = useCallback((studentId, field, value) => {
        const sanitizedValue = value.trim();
        if (sanitizedValue !== '' && (isNaN(sanitizedValue) || parseFloat(sanitizedValue) < 0 || parseFloat(sanitizedValue) > 100)) return;
        setStudents(prev => prev.map(s => s.id === studentId ? { ...s, [field]: sanitizedValue } : s));
    }, []);

    const handleSaveGrades = async () => {
        const gradesToSave = students.map(s => {
            const pursuit = ((parseFloat(s.firstSemExam)||0) + (parseFloat(s.midYearExam)||0) + (parseFloat(s.secondSemExam)||0)) / 3;
            return {
                studentId: s.id,
                firstSemExam: parseFloat(s.firstSemExam) || 0,
                midYearExam: parseFloat(s.midYearExam) || 0,
                secondSemExam: parseFloat(s.secondSemExam) || 0,
                finalExam: pursuit >= 90 ? 0 : (parseFloat(s.finalExam) || 0), // Don't save final exam if exempt
                supplementaryExam: parseFloat(s.supplementaryExam) || 0,
            };
        });
        try {
            await window.api.db.saveGrades(gradesToSave, selectedSubject);
            addNotification('تم حفظ الدرجات بنجاح!', 'success');
        } catch(error) { addNotification(`فشل حفظ الدرجات: ${error.message}`, 'error'); }
    };

    return (
        <div className="bg-white p-8 rounded-xl shadow-lg h-full flex flex-col animate-fade-in-up">
            <h2 className="text-3xl font-bold mb-6 text-gray-700">إدخال الدرجات</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg border">
                {[{label: 'الصف', value: selectedClass, handler: setSelectedClass, options: classes}, {label: 'الشعبة', value: selectedDivision, handler: setSelectedDivision, options: divisions, disabled: !selectedClass}, {label: 'المادة', value: selectedSubject, handler: setSelectedSubject, options: subjects, disabled: !selectedClass}].map(item => ( <div key={item.label}> <label className="block text-sm font-medium text-gray-600 mb-1">{item.label}</label> <select value={item.value} onChange={e => item.handler(e.target.value)} disabled={item.disabled} className="w-full p-2.5 border bg-white rounded-lg"> <option value="">-- اختر --</option> {item.options.map(c => <option key={c.id} value={c.id}>{c.name}</option>)} </select> </div> ))}
            </div>

            {selectedDivision && selectedSubject ? (
                 <div className="flex-grow overflow-auto border rounded-lg">
                    <table className="min-w-full bg-white">
                        <thead className="bg-gray-100 sticky top-0">
                            <tr>
                                <th className="py-3 px-4 text-right font-bold uppercase text-sm">اسم الطالب</th>
                                <th className="py-3 px-4 text-center font-bold uppercase text-sm">النصف الأول</th>
                                <th className="py-3 px-4 text-center font-bold uppercase text-sm">نصف السنة</th>
                                <th className="py-3 px-4 text-center font-bold uppercase text-sm">النصف الثاني</th>
                                <th className="py-3 px-4 text-center font-bold uppercase text-sm">السعي السنوي</th>
                                <th className="py-3 px-4 text-center font-bold uppercase text-sm">الامتحان النهائي</th>
                                <th className="py-3 px-4 text-center font-bold uppercase text-sm">امتحان الإكمال</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {students.map(student => <GradeRow key={student.id} student={student} onGradeChange={handleGradeChange} />)}
                        </tbody>
                    </table>
                 </div>
            ) : ( <div className="flex-grow flex items-center justify-center text-center text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed"> <p>يرجى اختيار الصف والشعبة والمادة لعرض قائمة الطلاب.</p> </div> )}
             {students.length > 0 && <div className="mt-6 text-left"> <button onClick={handleSaveGrades} className="bg-blue-600 text-white px-8 py-2.5 rounded-lg hover:bg-blue-700 font-semibold shadow-sm">حفظ كل الدرجات</button> </div>}
        </div>
    );
};

export default GradeManager;


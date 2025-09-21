import React, {useState, useEffect } from 'react';
import { Printer, X } from 'lucide-react';
const ReportModal = ({ student, classId, onClose }) => {
    const [reportData, setReportData] = useState(null);
    const [studentInfo, setStudentInfo] = useState(null);

    useEffect(() => {
        const generateReport = async () => {
            const subjects = await window.api.db.all('SELECT * FROM Subjects WHERE classId = ? ORDER BY name', [classId]);
            const grades = await window.api.db.all('SELECT * FROM Grades WHERE studentId = ?', [student.id]);
            const studentDetails = await window.api.db.get(`
                SELECT s.name as studentName, d.name as divisionName, c.name as className
                FROM Students s JOIN Divisions d ON s.divisionId = d.id JOIN Classes c ON d.classId = c.id
                WHERE s.id = ?`, [student.id]);
            setStudentInfo(studentDetails);

            const gradesMap = grades.reduce((acc, g) => ({ ...acc, [g.subjectId]: g }), {});

            let failingSubjectsCount = 0;
            const allAnnualPursuits = [];

            const results = subjects.map(subject => {
                const grade = gradesMap[subject.id] || { firstSemExam: 0, midYearExam: 0, secondSemExam: 0, finalExam: 0, supplementaryExam: 0 };
                
                const annualPursuit = ((grade.firstSemExam + grade.midYearExam + grade.secondSemExam) / 3);
                allAnnualPursuits.push(annualPursuit);
                
                const isIndividuallyExempt = annualPursuit >= 90;
                
                let gradeBeforeSup;
                if (isIndividuallyExempt) {
                    gradeBeforeSup = annualPursuit;
                } else if (grade.finalExam > 0) {
                    gradeBeforeSup = (annualPursuit * 0.3) + (grade.finalExam * 0.7);
                } else {
                    gradeBeforeSup = annualPursuit;
                }
                
                let finalGrade = gradeBeforeSup;

                if (Math.round(finalGrade) < 50 && grade.supplementaryExam > 0) {
                    finalGrade = grade.supplementaryExam;
                }
                
                const roundedFinalGrade = Math.round(finalGrade);
                let subjectResult = roundedFinalGrade >= 50 ? 'ناجح' : 'راسب';
                
                if (isIndividuallyExempt) {
                    subjectResult = 'معفى';
                }

                if (Math.round(gradeBeforeSup) < 50) {
                    failingSubjectsCount++;
                }

                return {
                    subjectName: subject.name,
                    firstSemExam: grade.firstSemExam,
                    midYearExam: grade.midYearExam,
                    secondSemExam: grade.secondSemExam,
                    annualPursuit: parseFloat(annualPursuit.toFixed(2)),
                    finalExam: grade.finalExam,
                    supplementaryExam: grade.supplementaryExam,
                    finalGrade: roundedFinalGrade,
                    subjectResult,
                    isIndividuallyExempt,
                };
            });
            
            const totalAnnualPursuit = allAnnualPursuits.reduce((acc, p) => acc + p, 0);
            const overallAverage = totalAnnualPursuit / (allAnnualPursuits.length || 1);
            
            const hasLowPursuit = allAnnualPursuits.some(p => p < 75);
            const isGenerallyExempt = (overallAverage >= 85 && !hasLowPursuit);
            
            let finalResult;
            if (isGenerallyExempt) {
                finalResult = 'ناجح (إعفاء عام)';
            } else {
                if (failingSubjectsCount === 0) finalResult = 'ناجح';
                else if (failingSubjectsCount <= 2) finalResult = 'مكمل';
                else finalResult = 'راسب';
            }

            setReportData({ results, overallAverage: parseFloat(overallAverage.toFixed(2)), isGenerallyExempt, finalResult });
        };
        generateReport();
    }, [student, classId]);

    const handlePrint = () => window.print();

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4 animate-fade-in">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl max-h-[95vh] flex flex-col">
                <div className="p-4 border-b flex justify-between items-center no-print">
                    <h3 className="text-xl font-bold text-gray-700">كشف درجات الطالب</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-800"><X /></button>
                </div>
                
                {!reportData || !studentInfo ? (<div className="flex-grow flex justify-center items-center"><p>جارٍ تحميل بيانات النتيجة...</p></div>) : (
                    <div id="print-section" className="p-8 overflow-y-auto">
                        <header className="mb-8 border-b pb-4">
                            <div className="flex justify-between items-center mb-6">
                                <div className="text-center">
                                    <h2 className="text-xl font-bold text-gray-800">متوسطة المجد للبنين</h2>
                                    <p className="text-sm text-gray-500">وزارة التربية</p>
                                </div>
                                <img src={"/logo.png"} alt="شعار المدرسة" className="h-24 w-24" />
                                <div className="text-center">
                                    <p className="text-sm font-semibold">العام الدراسي: 2025-2026</p>
                                    <p className="text-sm font-semibold">الدور: الأول</p>
                                </div>
                            </div>
                        </header>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mb-8 text-lg">
                            <p><span className="font-semibold text-gray-600">اسم الطالب:</span> {studentInfo.studentName}</p>
                            <p><span className="font-semibold text-gray-600">الصف:</span> {studentInfo.className}</p>
                        </div>

                        <table className="w-full mb-8 text-md border-collapse">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="p-3 border text-right font-bold text-gray-700">المادة</th>
                                    <th className="p-2 border text-center font-bold text-gray-700">النصف الأول</th>
                                    <th className="p-2 border text-center font-bold text-gray-700">نصف السنة</th>
                                    <th className="p-2 border text-center font-bold text-gray-700">النصف الثاني</th>
                                    <th className="p-3 border text-center font-bold text-gray-700">السعي السنوي</th>
                                    <th className="p-3 border text-center font-bold text-gray-700">النهائي</th>
                                    <th className="p-3 border text-center font-bold text-gray-700">الإكمال</th>
                                    <th className="p-3 border text-center font-bold text-gray-700">الدرجة النهائية</th>
                                    <th className="p-3 border text-center font-bold text-gray-700">النتيجة</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.results.map((r, i) => (
                                    <tr key={i}>
                                        <td className="p-3 border text-right font-medium">{r.subjectName}</td>
                                        <td className="p-2 border text-center font-semibold">{r.firstSemExam}</td>
                                        <td className="p-2 border text-center font-semibold">{r.midYearExam}</td>
                                        <td className="p-2 border text-center font-semibold">{r.secondSemExam}</td>
                                        <td className={`p-3 border text-center font-semibold ${r.isIndividuallyExempt ? 'text-green-600' : ''}`}>{r.annualPursuit}</td>
                                        <td className="p-3 border text-center font-semibold">{r.isIndividuallyExempt ? '-' : r.finalExam}</td>
                                        <td className="p-3 border text-center font-semibold">{r.supplementaryExam > 0 ? r.supplementaryExam : '-'}</td>
                                        <td className={`p-3 border text-center font-bold text-xl ${r.finalGrade < 50 ? 'text-red-600' : 'text-blue-700'}`}>{r.finalGrade}</td>
                                        <td className={`p-3 border text-center font-semibold ${r.subjectResult === 'راسب' ? 'text-red-600' : r.subjectResult === 'معفى' ? 'text-green-700' : 'text-gray-800'}`}>{r.subjectResult}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        
                        <div className="mt-8 p-6 bg-gray-50 rounded-lg grid grid-cols-1 md:grid-cols-2 gap-6 text-center">
                            <div>
                                <h4 className="font-bold text-gray-500 uppercase text-sm tracking-wider">المعدل العام للسعي</h4>
                                <p className={`font-bold text-3xl mt-1 ${reportData.overallAverage < 50 ? 'text-red-600' : 'text-green-700'}`}>{reportData.overallAverage}%</p>
                            </div>
                            <div>
                                <h4 className="font-bold text-gray-500 uppercase text-sm tracking-wider">النتيجة النهائية</h4>
                                <p className={`font-bold text-3xl mt-1 ${reportData.finalResult.includes('راسب') ? 'text-red-600' : 'text-green-700'}`}>{reportData.finalResult}</p>
                            </div>
                        </div>
                    </div>
                )}

                <div className="p-4 border-t text-left bg-gray-50 rounded-b-lg no-print">
                    <button onClick={handlePrint} disabled={!reportData} className="bg-teal-600 text-white px-6 py-2.5 rounded-lg hover:bg-teal-700 flex items-center shadow-sm font-semibold disabled:bg-gray-400">
                        <Printer className="h-5 w-5 ml-2" /> طباعة
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ReportModal;


import React, { useState } from 'react';
import HomePage from './components/HomePage';
import DataManager from './components/DataManager';
import GradeManager from './components/GradeManager';
import ReportManager from './components/ReportManager';

const App = () => {
  const [activeView, setActiveView] = useState('home');

  const renderView = () => {
    switch (activeView) {
      case 'classes': return <DataManager key="classes" title="الصفوف الدراسية" table="Classes" fields={[{ name: 'name', label: 'اسم الصف', type: 'text' }]} />;
      case 'divisions': return <DataManager key="divisions" title="الشعب" table="Divisions" fields={[{ name: 'name', label: 'اسم الشعبة', type: 'text' }, { name: 'classId', label: 'الصف', type: 'select', foreignTable: 'Classes' }]} />;
      case 'subjects': return <DataManager key="subjects" title="المواد الدراسية" table="Subjects" fields={[{ name: 'name', label: 'اسم المادة', type: 'text' }, { name: 'classId', label: 'الصف', type: 'select', foreignTable: 'Classes' }]} />;
      case 'students': return <DataManager key="students" title="الطلاب" table="Students" fields={[{ name: 'name', label: 'اسم الطالب', type: 'text' }, { name: 'divisionId', label: 'الشعبة', type: 'select', foreignTable: 'Divisions' }]} />;
      case 'grades': return <GradeManager />;
      case 'reports': return <ReportManager />;
      default: return <HomePage setActiveView={setActiveView} />;
    }
  };

  const navItems = [
    { id: 'home', label: 'الرئيسية' },
    { id: 'classes', label: 'الصفوف' },
    { id: 'divisions', label: 'الشعب' },
    { id: 'subjects', label: 'المواد الدراسية' },
    { id: 'students', label: 'الطلاب' },
    { id: 'grades', label: 'إدخال الدرجات' },
    { id: 'reports', label: 'التقارير والنتائج' },
  ];

  return (
    <div className="flex flex-row-reverse h-screen bg-gray-100 font-sans">
      <aside className="w-64 bg-white text-gray-800 p-6 flex flex-col shadow-lg">
        <div className="text-right mb-12">
          <h1 className="text-2xl font-bold text-gray-800">إدارة المدرسة</h1>
        </div>
        <nav className="flex-grow">
          <ul>
            {navItems.map(item => (
              <li key={item.id} className="mb-3">
                <a
                  href="#"
                  onClick={(e) => { e.preventDefault(); setActiveView(item.id); }}
                  className={`block w-full text-right p-3 rounded-lg transition-all duration-200 text-md font-semibold ${activeView === item.id ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-gray-200 text-gray-600'}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="text-center text-xs text-gray-400">
            <p>الإصدار 1.1.0</p>
        </div>
      </aside>
      <main className="flex-1 p-6 lg:p-10 overflow-y-auto">
        {renderView()}
      </main>
    </div>
  );
};

export default App;


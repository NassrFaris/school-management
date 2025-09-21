import React from 'react';

const HomeCard = ({ title, description, onClick }) => {
    return (
        <div
            onClick={onClick}
            className={`p-6 bg-white rounded-xl shadow-md cursor-pointer transition-all duration-300 hover:shadow-xl hover:-translate-y-2 border border-gray-200`}
        >
            <h3 className="font-bold text-xl text-center text-gray-700">{title}</h3>
            <p className="text-sm text-center text-gray-500 mt-2">{description}</p>
        </div>
    );
};

const HomePage = ({ setActiveView }) => (
    <div className="animate-fade-in-up">
        <header className="mb-10">
            <h1 className="text-4xl font-bold text-gray-800 mb-2">لوحة التحكم الرئيسية</h1>
            <p className="text-lg text-gray-500">
                أهلاً بك في نظام إدارة المدارس. اختر أحد الأقسام للبدء.
            </p>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <HomeCard
                title="إدارة الطلاب"
                description="تسجيل وتعديل بيانات الطلاب بسهولة."
                onClick={() => setActiveView('students')}
            />
            <HomeCard
                title="رصد الدرجات"
                description="واجهة سريعة لإدخال درجات الطلاب لمختلف المواد."
                onClick={() => setActiveView('grades')}
            />
            <HomeCard
                title="تقارير ونتائج"
                description="استعراض وطباعة كشوف الدرجات والنتائج النهائية."
                onClick={() => setActiveView('reports')}
            />
        </div>
    </div>
);

export default HomePage;


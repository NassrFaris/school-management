import React from 'react';
import { AlertTriangle } from 'lucide-react';

const ConfirmationModal = ({ title, message, onConfirm, onCancel }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 animate-fade-in">
            <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-md text-center transform transition-transform duration-300 scale-100">
                <div className="mx-auto bg-red-100 rounded-full h-16 w-16 flex items-center justify-center mb-4">
                    <AlertTriangle className="h-8 w-8 text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">{title}</h3>
                <p className="mb-6 text-gray-500">{message}</p>
                <div className="flex justify-center gap-4">
                    <button onClick={onConfirm} className="bg-red-600 text-white px-8 py-2.5 rounded-lg hover:bg-red-700 font-semibold transition-colors shadow-sm">تأكيد الحذف</button>
                    <button onClick={onCancel} className="bg-gray-200 text-gray-800 px-8 py-2.5 rounded-lg hover:bg-gray-300 font-semibold transition-colors">إلغاء</button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmationModal;


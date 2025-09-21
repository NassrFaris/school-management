import React, { createContext, useState, useCallback } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

// إنشاء السياق (Context)
export const NotificationContext = createContext(null);

// أيقونات وأنماط لأنواع الإشعارات المختلفة
const notificationConfig = {
    success: {
        icon: <CheckCircle className="h-6 w-6 text-green-500" />,
        style: 'bg-green-50 border-green-400',
    },
    error: {
        icon: <XCircle className="h-6 w-6 text-red-500" />,
        style: 'bg-red-50 border-red-400',
    },
    warning: {
        icon: <AlertTriangle className="h-6 w-6 text-yellow-500" />,
        style: 'bg-yellow-50 border-yellow-400',
    },
    info: {
        icon: <Info className="h-6 w-6 text-blue-500" />,
        style: 'bg-blue-50 border-blue-400',
    }
};

// مكون "مزود الإشعارات"
export const NotificationProvider = ({ children }) => {
    const [notifications, setNotifications] = useState([]);

    // وظيفة لإزالة إشعار معين
    const removeNotification = useCallback((id) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    }, []);

    // وظيفة لإضافة إشعار جديد
    const addNotification = useCallback((message, type = 'info', duration = 5000) => {
        const id = Math.random().toString(36).substr(2, 9);
        const newNotification = { id, message, type };
        
        setNotifications(prev => [newNotification, ...prev]);

        // إزالة الإشعار تلقائياً بعد مدة معينة
        setTimeout(() => {
            removeNotification(id);
        }, duration);
    }, [removeNotification]);

    return (
        <NotificationContext.Provider value={{ addNotification }}>
            {children}
            {/* حاوية لعرض الإشعارات في زاوية الشاشة */}
            <div className="fixed top-5 left-5 z-[100] w-full max-w-sm space-y-3">
                {notifications.map(notification => {
                    const config = notificationConfig[notification.type] || notificationConfig.info;
                    return (
                        <div
                            key={notification.id}
                            className={`relative flex items-start gap-4 p-4 rounded-lg border shadow-lg animate-fade-in-down ${config.style}`}
                        >
                            <div className="flex-shrink-0">{config.icon}</div>
                            <div className="flex-1">
                                <p className="text-sm font-semibold text-gray-800">{notification.message}</p>
                            </div>
                            <button onClick={() => removeNotification(notification.id)} className="absolute top-2 right-2 text-gray-400 hover:text-gray-600">
                                <X size={16} />
                            </button>
                        </div>
                    );
                })}
            </div>
        </NotificationContext.Provider>
    );
};


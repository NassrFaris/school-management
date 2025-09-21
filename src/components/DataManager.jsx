import React, { useState, useEffect, useCallback, useContext } from 'react';
import { Trash2, Edit, Plus, Search } from 'lucide-react';
import ConfirmationModal from './ConfirmationModal';
import { NotificationContext } from './NotificationProvider';

const DataManager = ({ title, table, fields }) => {
    const [data, setData] = useState([]);
    const [foreignData, setForeignData] = useState({});
    const initialFormState = fields.reduce((acc, field) => ({ ...acc, [field.name]: '' }), {});
    const [formState, setFormState] = useState(initialFormState);
    const [editingId, setEditingId] = useState(null);
    const [addFormSelectedClass, setAddFormSelectedClass] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [showDeleteModal, setShowDeleteModal] = useState(null);

    const [filterClass, setFilterClass] = useState('');
    const [filterDivision, setFilterDivision] = useState('');
    
    const { addNotification } = useContext(NotificationContext);

    const isStudentManager = table === 'Students';

    const fetchData = useCallback(async () => {
        try {
             let query, params;
             if (isStudentManager) {
                query = `SELECT s.id, s.name, s.divisionId, d.name as divisionName, c.name as className, d.classId 
                         FROM Students s 
                         JOIN Divisions d ON s.divisionId = d.id
                         JOIN Classes c ON d.classId = c.id
                         ${filterDivision ? 'WHERE s.divisionId = ?' : ''}
                         ORDER BY s.name`;
                params = filterDivision ? [filterDivision] : [];

            } else {
                query = `SELECT * FROM ${table} ORDER BY name`;
                params = [];
            }
            
            const result = await window.api.db.all(query, params);
            
            if (!isStudentManager) {
                 const populatedData = await Promise.all(result.map(async item => {
                    const populatedItem = { ...item };
                    for (const field of fields) {
                        if (field.foreignTable) {
                            const fkData = await window.api.db.get(`SELECT name FROM ${field.foreignTable} WHERE id = ?`, [item[field.name]]);
                            populatedItem[`${field.name}_name`] = fkData ? fkData.name : 'غير محدد';
                        }
                    }
                    return populatedItem;
                }));
                setData(populatedData);
            } else {
                 setData(result);
            }
        } catch (error) {
            console.error(`Failed to fetch ${table}:`, error);
            addNotification(`فشل جلب البيانات: ${error.message}`, 'error');
        }
    }, [table, fields, isStudentManager, filterDivision, addNotification]);

    const fetchForeignData = useCallback(async () => {
        try {
            const fData = {};
            const allForeignTables = new Set(fields.map(f => f.foreignTable).filter(Boolean));
            if (isStudentManager) {
                allForeignTables.add('Classes');
                allForeignTables.add('Divisions');
            }

            for (const ft of allForeignTables) {
                const result = await window.api.db.all(`SELECT * FROM ${ft} ORDER BY name`);
                fData[ft] = result;
            }
            setForeignData(fData);
        } catch (error) {
             console.error(`Failed to fetch foreign data:`, error);
             addNotification('فشل جلب البيانات المترابطة', 'error');
        }
    }, [fields, isStudentManager, addNotification]);

    useEffect(() => {
        fetchForeignData();
    }, [fetchForeignData]);
    
    useEffect(() => {
        // Fetch data only when filters are set for students, or always for others
        if (!isStudentManager || (isStudentManager && filterDivision)) {
            fetchData();
        } else {
            setData([]); // Clear data if no division is selected for students
        }
    }, [fetchData, isStudentManager, filterDivision]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };

    const handleAddFormClassChange = (e) => {
        setAddFormSelectedClass(e.target.value);
        setFormState(prev => ({...prev, divisionId: ''}));
    }

    const resetForm = () => {
        setFormState(initialFormState);
        setEditingId(null);
        if(isStudentManager) setAddFormSelectedClass('');
    };

    const handleSave = async () => {
        const itemToSave = { ...formState };
        if (itemToSave.divisionId) itemToSave.divisionId = Number(itemToSave.divisionId);

        const values = fields.map(f => itemToSave[f.name]);

        if (values.some(v => v === '')) {
            addNotification('يرجى ملء جميع الحقول', 'warning');
            return;
        }
        
        try {
            if(editingId) {
                const setClause = fields.map(f => `${f.name} = ?`).join(', ');
                await window.api.db.run(`UPDATE ${table} SET ${setClause} WHERE id = ?`, [...values, editingId]);
                addNotification('تم تعديل العنصر بنجاح', 'success');
            } else {
                const fieldNames = fields.map(f => f.name).join(', ');
                const placeholders = fields.map(() => '?').join(', ');
                await window.api.db.run(`INSERT INTO ${table} (${fieldNames}) VALUES (${placeholders})`, values);
                addNotification('تمت إضافة العنصر بنجاح', 'success');
            }
            resetForm();
            fetchData();
        } catch (error) {
             addNotification(`حدث خطأ: ${error.message}. قد يكون الاسم مكرراً.`, 'error');
        }
    };
    
    const handleEdit = (item) => {
        if (isStudentManager) {
            setAddFormSelectedClass(item.classId);
            setFormState({ name: item.name, divisionId: item.divisionId });
        } else {
            const flatItem = fields.reduce((acc, field) => ({ ...acc, [field.name]: item[field.name] }), {});
            setFormState(flatItem);
        }
        setEditingId(item.id);
        window.scrollTo(0, 0);
    }

    const handleDeleteItem = async (id) => {
        try {
            await window.api.db.run(`DELETE FROM ${table} WHERE id = ?`, [id]);
            addNotification('تم حذف العنصر بنجاح', 'success');
            fetchData();
            setShowDeleteModal(null);
        } catch (error) {
             addNotification(`حدث خطأ: ${error.message}.`, 'error');
        }
    };

    const finalFilteredData = data.filter(item =>
        (item.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    const divisionsForAddForm = (foreignData['Divisions'] || []).filter(d => d.classId == addFormSelectedClass);
    const divisionsForFilter = (foreignData['Divisions'] || []).filter(d => d.classId == filterClass);

    return (
        <div className="bg-white p-8 rounded-xl shadow-lg h-full flex flex-col animate-fade-in-up">
            <h2 className="text-3xl font-bold mb-6 text-gray-700">{title}</h2>
            
            <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
                 <h3 className="font-semibold text-lg mb-4 text-gray-600">{editingId ? 'تعديل عنصر' : 'إضافة عنصر جديد'}</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                     {isStudentManager ? (
                        <>
                           <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">اسم الطالب</label>
                                <input type="text" name="name" value={formState.name || ''} onChange={handleInputChange} className="w-full p-2.5 border border-gray-300 rounded-lg" placeholder="أدخل اسم الطالب" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">الصف</label>
                                <select value={addFormSelectedClass} onChange={handleAddFormClassChange} className="w-full p-2.5 border border-gray-300 bg-white rounded-lg">
                                    <option value="">-- اختر الصف --</option>
                                    {foreignData['Classes']?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">الشعبة</label>
                                <select name="divisionId" value={formState.divisionId || ''} onChange={handleInputChange} disabled={!addFormSelectedClass} className="w-full p-2.5 border border-gray-300 bg-white rounded-lg disabled:bg-gray-100">
                                    <option value="">-- اختر الشعبة --</option>
                                    {divisionsForAddForm?.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </select>
                            </div>
                        </>
                     ) : ( fields.map(field => ( <div key={field.name}> <label className="block text-sm font-medium text-gray-600 mb-1">{field.label}</label> {field.type === 'select' ? ( <select name={field.name} value={formState[field.name] || ''} onChange={handleInputChange} className="w-full p-2.5 border border-gray-300 bg-white rounded-lg"> <option value="">-- اختر --</option> {foreignData[field.foreignTable]?.map(option => <option key={option.id} value={option.id}>{option.name}</option>)} </select> ) : ( <input type={field.type} name={field.name} value={formState[field.name] || ''} onChange={handleInputChange} className="w-full p-2.5 border border-gray-300 rounded-lg" placeholder={`أدخل ${field.label}`} /> )} </div> )))}
                     <div className="flex gap-2">
                         {editingId ? (
                             <>
                                 <button onClick={handleSave} className="w-full bg-green-500 text-white px-4 py-2.5 rounded-lg hover:bg-green-600 font-semibold shadow-sm">حفظ</button>
                                 <button onClick={resetForm} className="w-full bg-gray-500 text-white px-4 py-2.5 rounded-lg hover:bg-gray-600 font-semibold shadow-sm">إلغاء</button>
                             </>
                         ) : ( <button onClick={handleSave} className="w-full bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 font-semibold shadow-sm flex items-center justify-center"> <Plus className="h-5 w-5 ml-2"/> إضافة </button> )}
                     </div>
                 </div>
            </div>

            <div className={`grid grid-cols-1 ${isStudentManager ? 'md:grid-cols-3' : 'md:grid-cols-1'} gap-4 mb-4 p-4 bg-gray-50 rounded-lg border`}>
                {isStudentManager && (
                    <>
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">عرض حسب الصف</label>
                            <select value={filterClass} onChange={e => { setFilterClass(e.target.value); setFilterDivision(''); setData([]); }} className="w-full p-2.5 border border-gray-300 bg-white rounded-lg">
                                <option value="">اختر صفاً لعرض الطلاب</option>
                                {foreignData['Classes']?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">عرض حسب الشعبة</label>
                            <select value={filterDivision} onChange={e => setFilterDivision(e.target.value)} disabled={!filterClass} className="w-full p-2.5 border border-gray-300 bg-white rounded-lg disabled:bg-gray-100">
                                <option value="">اختر شعبة...</option>
                                {divisionsForFilter?.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                        </div>
                    </>
                )}
                <div className={`${isStudentManager ? 'md:col-span-1' : 'col-span-full'}`}>
                    <label className="block text-sm font-medium text-gray-600 mb-1">بحث</label>
                    <div className="relative">
                        <input type="text" placeholder="ابحث بالاسم..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full p-2.5 pr-10 border border-gray-300 rounded-lg" />
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                    </div>
                </div>
            </div>

            <div className="flex-grow overflow-auto border rounded-lg">
                <table className="min-w-full bg-white">
                    <thead className="bg-gray-100 sticky top-0">
                        <tr>
                             {isStudentManager ? ( <> <th className="py-3 px-4 border-b text-right font-bold text-gray-600 uppercase text-sm">اسم الطالب</th> <th className="py-3 px-4 border-b text-right font-bold text-gray-600 uppercase text-sm">الصف</th> <th className="py-3 px-4 border-b text-right font-bold text-gray-600 uppercase text-sm">الشعبة</th> </> ) : ( fields.map(field => <th key={field.name} className="py-3 px-4 border-b text-right font-bold text-gray-600 uppercase text-sm">{field.label}</th>) )}
                            <th className="py-3 px-4 border-b text-right font-bold text-gray-600 uppercase text-sm">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {finalFilteredData.length > 0 ? finalFilteredData.map(item => (
                            <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                                {isStudentManager ? ( <> <td className="py-3 px-4 whitespace-nowrap">{item.name}</td> <td className="py-3 px-4 whitespace-nowrap">{item.className}</td> <td className="py-3 px-4 whitespace-nowrap">{item.divisionName}</td> </> ) : ( fields.map(field => ( <td key={field.name} className="py-3 px-4 whitespace-nowrap"> {field.foreignTable ? item[`${field.name}_name`] : item[field.name]} </td> )) )}
                                <td className="py-3 px-4">
                                    <div className="flex items-center gap-3">
                                        <button onClick={() => handleEdit(item)} className="text-blue-500 hover:text-blue-700"><Edit size={20}/></button>
                                        <button onClick={() => setShowDeleteModal(item)} className="text-red-500 hover:text-red-700"><Trash2 size={20}/></button>
                                    </div>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={isStudentManager ? 4 : fields.length + 1} className="text-center py-10 text-gray-500">
                                    {isStudentManager && !filterDivision ? "يرجى اختيار الصف والشعبة لعرض الطلاب." : "لا توجد بيانات لعرضها."}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {showDeleteModal && (<ConfirmationModal title="تأكيد الحذف" message={`هل أنت متأكد من حذف "${showDeleteModal.name}"؟`} onConfirm={() => handleDeleteItem(showDeleteModal.id)} onCancel={() => setShowDeleteModal(null)} />)}
        </div>
    );
};

export default DataManager;


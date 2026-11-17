import { createContext, useState } from "react";

export const FormContext = createContext();

export function FormProvider({ children }) {

    const [student, setStudent] = useState({
        nome: "",
        matricula: "",
        nascimento: "",
        email: "",
        telefone: "",
        rg: "",
        cpf: ""
    });

    const [activities, setActivities] = useState([]);

    const updateStudent = (campo, valor) => {
        setStudent(prev => ({
            ...prev,
            [campo]: valor
        }));
    };
    const addActivity = (activity) => {
        setActivities(prev => [...prev, activity]);
};

    const removeActivity = (index) => {
        setActivities(prev => prev.filter((_, i) => i !== index));
};

    return (
        <FormContext.Provider
            value={{
                student,
                updateStudent,
                activities,
                setActivities,
                addActivity,
                removeActivity
            }}
        >
            {children}
        </FormContext.Provider>
    );
}
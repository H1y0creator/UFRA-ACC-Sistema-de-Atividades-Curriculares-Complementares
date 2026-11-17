import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../layout/MainLayout";
import { FormContext } from "../context/FormContext";

function ActivitiesPage() {

    const navigate = useNavigate();

    const {
        activities,
        addActivity,
        removeActivity
    } = useContext(FormContext);

    const [activity, setActivity] = useState({
        nome: "",
        data: "",
        observacao: "",
        arquivo: null
    });

    function handleAdd() {

        if (!activity.nome || !activity.data || !activity.arquivo) {
            alert("Preencha todos os campos obrigatórios.");
            return;
        }

        addActivity(activity);

        setActivity({
            nome: "",
            data: "",
            observacao: "",
            arquivo: null
        });

        document.getElementById("arquivo").value = "";
    }

    return (

        <MainLayout>

            <div className="card shadow">

                <div className="card-body">

                    <h2>Atividades Complementares</h2>

                    <div className="mb-3">

                        <label>Nome da atividade</label>

                        <input
                            className="form-control"
                            value={activity.nome}
                            onChange={(e)=>setActivity({...activity,nome:e.target.value})}
                        />

                    </div>

                    <div className="mb-3">

                        <label>Data</label>

                        <input
                            type="date"
                            className="form-control"
                            value={activity.data}
                            onChange={(e)=>setActivity({...activity,data:e.target.value})}
                        />

                    </div>

                    <div className="mb-3">

                        <label>Comprovante</label>

                        <input
                            id="arquivo"
                            type="file"
                            className="form-control"
                            accept=".pdf,.png,.jpg,.jpeg"
                            onChange={(e)=>setActivity({
                                ...activity,
                                arquivo:e.target.files[0]
                            })}
                        />

                    </div>

                    <div className="mb-3">

                        <label>Observação</label>

                        <textarea
                            className="form-control"
                            rows="3"
                            value={activity.observacao}
                            onChange={(e)=>setActivity({
                                ...activity,
                                observacao:e.target.value
                            })}
                        />

                    </div>

                    <button
                        className="btn btn-success"
                        onClick={handleAdd}
                    >
                        Adicionar atividade
                    </button>

                </div>

            </div>

            <div className="card mt-4">

                <div className="card-body">

                    <h3>Atividades adicionadas</h3>

                    {
                        activities.length === 0 ?

                        <p>Nenhuma atividade cadastrada.</p>

                        :

                        activities.map((item,index)=>(
                            <div
                                key={index}
                                className="border rounded p-3 mb-3"
                            >

                                <h5>{item.nome}</h5>

                                <p>Data: {item.data}</p>

                                <p>Arquivo: {item.arquivo.name}</p>

                                <button
                                    className="btn btn-danger btn-sm"
                                    onClick={()=>removeActivity(index)}
                                >
                                    Remover
                                </button>

                            </div>
                        ))

                    }

                    <div className="text-end mt-4">

                        <button
                            className="btn btn-primary"
                            onClick={()=>navigate("/revisao")}
                        >
                            Próximo →
                        </button>

                    </div>

                </div>

            </div>

        </MainLayout>

    );

}

export default ActivitiesPage;
import { useContext } from "react";
import { useNavigate } from "react-router-dom";

import MainLayout from "../layout/MainLayout";
import { FormContext } from "../context/FormContext";

function StudentPage() {

    const navigate = useNavigate();

    const { student, updateStudent } = useContext(FormContext);

    return (

        <MainLayout>

            <div className="card shadow">

                <div className="card-body">

                    <h2 className="mb-4">
                        Dados do Discente
                    </h2>

                    <div className="mb-3">

                        <label>Nome Completo</label>

                        <input
                            className="form-control"
                            value={student.nome}
                            onChange={(e)=>updateStudent("nome",e.target.value)}
                        />

                    </div>

                    <div className="row">

                        <div className="col-md-6">

                            <label>Matrícula</label>

                            <input
                                className="form-control"
                                value={student.matricula}
                                onChange={(e)=>updateStudent("matricula",e.target.value)}
                            />

                        </div>

                        <div className="col-md-6">

                            <label>Data de Nascimento</label>

                            <input
                                type="date"
                                className="form-control"
                                value={student.nascimento}
                                onChange={(e)=>updateStudent("nascimento",e.target.value)}
                            />

                        </div>

                    </div>

                    <div className="row mt-3">

                        <div className="col-md-6">

                            <label>Email</label>

                            <input
                                type="email"
                                className="form-control"
                                value={student.email}
                                onChange={(e)=>updateStudent("email",e.target.value)}
                            />

                        </div>

                        <div className="col-md-6">

                            <label>Telefone</label>

                            <input
                                className="form-control"
                                value={student.telefone}
                                onChange={(e)=>updateStudent("telefone",e.target.value)}
                            />

                        </div>

                    </div>

                    <div className="row mt-3">

                        <div className="col-md-6">

                            <label>RG</label>

                            <input
                                className="form-control"
                                value={student.rg}
                                onChange={(e)=>updateStudent("rg",e.target.value)}
                            />

                        </div>

                        <div className="col-md-6">

                            <label>CPF</label>

                            <input
                                className="form-control"
                                value={student.cpf}
                                onChange={(e)=>updateStudent("cpf",e.target.value)}
                            />

                        </div>

                    </div>

                    <div className="text-end mt-4">

                        <button
                            className="btn btn-success"
                            onClick={()=>navigate("/atividades")}
                        >
                            Próximo →
                        </button>

                    </div>

                </div>

            </div>

        </MainLayout>

    );

}

export default StudentPage;
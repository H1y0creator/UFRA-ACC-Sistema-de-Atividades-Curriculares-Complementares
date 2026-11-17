function Header() {
  return (
    <header className="app-header">
      <div className="header-brand">
        <img className="ufra-logo" src="/ufra-logo.png" alt="Brasão da Universidade Federal Rural da Amazônia" />
        <div className="header-copy">
          <h1>Formulário de ACC</h1>
          <p>Submissão de Atividades Complementares Curriculares</p>
        </div>
      </div>
      <div className="institution-label">UNIVERSIDADE FEDERAL<br />RURAL DA AMAZÔNIA</div>
    </header>
  );
}
export default Header;

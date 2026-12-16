import { Link } from "react-router-dom";
function Header() {
  return (
    <header className="app-header">
      <Link to="/" className="header-brand" aria-label="Portal acadêmico UFRA - início">
        <img className="ufra-logo" src="/ufra-logo.png" alt="Brasão da Universidade Federal Rural da Amazônia" />
        <div className="header-copy"><h1>Portal Acadêmico</h1><p>Protocolos e documentação universitária</p></div>
      </Link>
      <div className="institution-label">UNIVERSIDADE FEDERAL<br />RURAL DA AMAZÔNIA</div>
    </header>
  );
}
export default Header;

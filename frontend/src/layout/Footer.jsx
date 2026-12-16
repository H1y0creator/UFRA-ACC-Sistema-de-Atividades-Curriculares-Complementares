import { Link } from "react-router-dom";
function Footer() {
  return (
    <footer className="app-footer">
      <span>Portal Acadêmico • Universidade Federal Rural da Amazônia</span>
      <Link to="/acc">Acessar formulário de ACC</Link>
      <span>Ambiente de demonstração.</span>
    </footer>
  );
}
export default Footer;

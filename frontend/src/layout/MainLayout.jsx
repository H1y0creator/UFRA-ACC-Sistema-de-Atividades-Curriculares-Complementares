import Header from "./Header";
import Footer from "./Footer";

function MainLayout({ children }) {
  return (
    <div className="app-shell">
      <div className="content-width">
        <Header />
        <main className="main-content">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
export default MainLayout;

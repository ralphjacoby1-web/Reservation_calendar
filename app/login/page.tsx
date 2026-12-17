import { LoginScreen, RMonogram } from "ralph-login";
import loginArt from "ralph-login/login-art.png";
import "ralph-login/styles.css";
import { login } from "./actions";

export default function LoginPage() {
  return (
    <LoginScreen
      action={login}
      logo={<RMonogram title="Reservas" />}
      title="¡Hola de nuevo!"
      subtitle="Tus reservas de Airbnb, Booking y manuales, en un solo lugar."
      image={loginArt}
      footer={["Calendario de reservas", "Alquileres temporarios"]}
    />
  );
}

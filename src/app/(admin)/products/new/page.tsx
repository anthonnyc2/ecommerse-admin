import { Metadata } from "next";
import NewProductClient from "./NewProductClient";

export const metadata: Metadata = {
  title: "Registro de Nuevo Producto",
};

export default function NewProductPage() {
  return <NewProductClient />;
}

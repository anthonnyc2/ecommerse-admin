import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import CustomerForm from "./CustomerForm";

/**
 * MOCKING DE DEPENDENCIAS
 * -----------------------
 * En Next.js, algunos componentes como Link o hooks de navegación pueden fallar en JSDOM
 * si no se mockean. Aquí sustituimos el Link real por un <a> simple para la prueba.
 */
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

/**
 * Mock para el componente Breadcrumbs.
 * No necesitamos probar su lógica interna aquí, solo verificar que el contenedor
 * principal se renderiza si se pasan los props necesarios.
 */
vi.mock("../../../components/Breadcrumbs", () => ({
  default: () => <div data-testid="breadcrumbs" />,
}));

describe("CustomerForm Component", () => {
  // Creamos un mock de la acción que se ejecutará al enviar el formulario
  const mockAction = vi.fn().mockResolvedValue({ error: undefined });

  // Props base reutilizables para los tests
  const defaultProps = {
    action: mockAction,
    title: "Crear Nuevo Cliente",
    submitLabel: "Guardar Cliente",
  };

  /**
   * TEST 1: Renderizado Inicial
   * Objetivo: Confirmar que el componente muestra el título, las etiquetas y los inputs
   * esperados según los props proporcionados.
   */
  it("debe renderizar correctamente el título y los campos básicos", () => {
    // Renderizamos el componente en el DOM virtual de JSDOM
    render(<CustomerForm {...defaultProps} />);

    // Buscamos elementos por texto o etiquetas (Labels asociados a Inputs)
    // Usar regex ( /.../i ) permite que la búsqueda sea insensible a mayúsculas
    expect(screen.getByText("Crear Nuevo Cliente")).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Teléfono/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Nota Interna/i)).toBeInTheDocument();

    // Verificamos que el botón de submit tenga el texto correcto
    expect(screen.getByRole("button", { name: /Guardar Cliente/i })).toBeInTheDocument();
  });

  /**
   * TEST 2: Validaciones HTML5
   * Objetivo: Asegurar que los campos marcados como obligatorios en el código
   * tengan el atributo 'required' para que el navegador detenga el envío si están vacíos.
   */
  it("debe tener los atributos 'required' en los campos obligatorios", () => {
    render(<CustomerForm {...defaultProps} />);

    // Obtenemos los inputs mediante su Label
    const nameInput = screen.getByLabelText(/Nombre/i);
    const phoneInput = screen.getByLabelText(/Teléfono/i);

    // Jest-DOM proporciona el matcher .toBeRequired()
    expect(nameInput).toBeRequired();
    expect(phoneInput).toBeRequired();
  });

  /**
   * TEST 3: Flujo de Envío (Submission)
   * Objetivo: Simular la interacción completa del usuario y verificar que
   * los datos del formulario lleguen correctamente a la acción (Server Action).
   */
  it("debe llamar a la acción con los datos del formulario al hacer submit", async () => {
    render(<CustomerForm {...defaultProps} />);

    // 1. Identificamos los elementos interactivos
    const nameInput = screen.getByLabelText(/Nombre/i);
    const phoneInput = screen.getByLabelText(/Teléfono/i);
    const emailInput = screen.getByLabelText(/Email/i);
    const submitButton = screen.getByRole("button", { name: /Guardar Cliente/i });

    // 2. Simulamos la escritura del usuario (Cambio de estado en el input)
    fireEvent.change(nameInput, { target: { value: "Juan Pérez" } });
    fireEvent.change(phoneInput, { target: { value: "8095551234" } });
    fireEvent.change(emailInput, { target: { value: "juan@example.com" } });

    // 3. Simulamos el clic en el botón de Guardar
    // Testing Library detectará que es un botón 'submit' dentro de un form
    // y disparará la Server Action vinculada.
    fireEvent.click(submitButton);

    // 4. Verificaciones de la llamada
    // La acción es llamada con (prevState, formData) debido a useActionState.
    expect(mockAction).toHaveBeenCalled();

    // Recuperamos el segundo argumento (FormData) de la primera llamada al mock
    const formData = mockAction.mock.calls[0][1] as FormData;

    // Verificamos que los valores del FormData coincidan con lo que escribimos
    expect(formData.get("name")).toBe("Juan Pérez");
    expect(formData.get("phone")).toBe("8095551234");
    expect(formData.get("email")).toBe("juan@example.com");
  });

  /**
   * TEST 4: Filtrado de caracteres (Lógica de Negocio en UI)
   * Objetivo: Verificar que el campo 'Nombre' limpie caracteres especiales no permitidos
   * ya que tiene un controlador 'onChange' con un Regex específico.
   */
  it("debe filtrar caracteres especiales en el campo Nombre", () => {
    render(<CustomerForm {...defaultProps} />);

    const nameInput = screen.getByLabelText(/Nombre/i) as HTMLInputElement;

    // Intentamos escribir un nombre con símbolos especiales (@#$%!)
    // Simulamos el evento 'change' que dispara el 'onChange' del componente
    fireEvent.change(nameInput, { target: { value: "Juan @Pérez #123!" } });

    // La lógica del componente es:
    // e.target.value = e.target.value.replace(/[^a-zA-Z0-9\sñÑáéíóúÁÉÍÓÚ]/g, '');

    // Verificamos que los símbolos hayan sido eliminados del valor del input
    expect(nameInput.value).toBe("Juan Pérez 123");
  });

  /**
   * TEST 5: Filtrado de caracteres en Teléfono
   * Objetivo: Confirmar que el campo 'Teléfono' solo permite dígitos numéricos.
   */
  it("debe filtrar caracteres no numéricos en el campo Teléfono pero permitir el '+'", () => {
    render(<CustomerForm {...defaultProps} />);

    const phoneInput = screen.getByLabelText(/Teléfono/i) as HTMLInputElement;

    // Intentamos escribir un número internacional con formato
    fireEvent.change(phoneInput, { target: { value: "+591 784-36728" } });

    // La lógica aplicada es: e.target.value = e.target.value.replace(/[^+0-9]/g, "");
    // Verificamos que se mantenga el '+' y los números, pero se quiten espacios y guiones
    expect(phoneInput.value).toBe("+59178436728");
  });

  /**
   * TEST 6: Modo Edición (Pre-llenado)
   * Objetivo: Verificar que el componente cargue correctamente datos existentes
   * cuando se le pasan 'defaultValues'.
   */
  it("debe pre-llenar el formulario cuando se proporcionan valores por defecto", () => {
    const editProps = {
      ...defaultProps,
      defaultValues: {
        id: "cust_123",
        name: "María Garcia",
        email: "maria@example.com",
        phone: "12345678",
        note: "Cliente VIP",
      },
    };

    render(<CustomerForm {...editProps} />);

    expect(screen.getByLabelText(/Nombre/i)).toHaveValue("María Garcia");
    expect(screen.getByLabelText(/Email/i)).toHaveValue("maria@example.com");
    expect(screen.getByLabelText(/Teléfono/i)).toHaveValue("12345678");
    expect(screen.getByLabelText(/Nota Interna/i)).toHaveValue("Cliente VIP");

    // Verificamos que el input oculto del ID esté presente para la edición
    // Usamos querySelector directamente ya que los forms sin label no siempre tienen el rol 'form'
    const idInput = document.querySelector('input[name="id"]');
    expect(idInput).toHaveValue("cust_123");
  });

  /**
   * TEST 7: Visualización de Errores del Servidor
   * Objetivo: Confirmar que si la acción devuelve un error, este se muestra en la interfaz.
   */
  it("debe mostrar el mensaje de error si la acción falla", async () => {
    // Definimos un mensaje de error específico
    const errorMessageText = "El número de teléfono ya está registrado";
    const errorAction = vi.fn().mockResolvedValue({ error: errorMessageText });

    render(<CustomerForm {...defaultProps} action={errorAction} />);

    const nameInput = screen.getByLabelText(/Nombre/i);
    const phoneInput = screen.getByLabelText(/Teléfono/i);
    const submitButton = screen.getByRole("button", { name: /Guardar Cliente/i });

    // Llenamos campos mínimos obligatorios para evitar que el navegador bloquee el submit
    fireEvent.change(nameInput, { target: { value: "Prueba Error" } });
    fireEvent.change(phoneInput, { target: { value: "123456" } });

    // Disparamos el submit
    fireEvent.click(submitButton);

    // Esperamos a que el mensaje de error aparezca en el DOM
    // findByText es asíncrono y re-intenta hasta que el elemento aparece o hay timeout
    const errorAlert = await screen.findByText(errorMessageText);
    expect(errorAlert).toBeInTheDocument();

    // Verificamos que el contenedor tenga los estilos de error (bg-red-50)
    expect(errorAlert).toHaveClass("bg-red-50");
  });
});

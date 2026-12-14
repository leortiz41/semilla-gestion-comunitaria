import { Component, type ReactNode } from 'react';
import { registrarErrorRender } from '../../infraestructura/observabilidad/sentry';

type Props = { children: ReactNode };
type State = { fallo: boolean };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { fallo: false };

  static getDerivedStateFromError(): State {
    return { fallo: true };
  }

  componentDidCatch(): void {
    registrarErrorRender();
  }

  private recuperar = (): void => {
    const url = new URL(window.location.href);
    if (import.meta.env.DEV && url.searchParams.has('pruebaErrorBoundary')) {
      url.searchParams.delete('pruebaErrorBoundary');
      window.location.replace(url.href);
      return;
    }
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.fallo) return this.props.children;
    return (
      <main role="alert" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1.5rem', background: '#f3f6ef', color: '#355c3a' }}>
        <section style={{ maxWidth: '36rem', textAlign: 'center' }}>
          <h1>No fue posible cargar esta pantalla</h1>
          <p>Semilla ha encontrado un inconveniente inesperado. Puedes intentar cargar nuevamente la aplicación.</p>
          <button type="button" className="primary-button" onClick={this.recuperar}>
            Volver a intentar
          </button>
          <p>SEMILLA · Recursos que generan desarrollo</p>
        </section>
      </main>
    );
  }
}

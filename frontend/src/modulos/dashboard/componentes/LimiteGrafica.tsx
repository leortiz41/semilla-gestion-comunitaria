import { Component, type ReactNode } from 'react';
import { registrarErrorRender } from '../../../infraestructura/observabilidad/sentry';

// Un fallo al importar o renderizar una gráfica no debe derribar el Dashboard
// ni impedir el acceso al resto de los módulos administrativos.
export default class LimiteGrafica extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  componentDidCatch(): void {
    registrarErrorRender();
  }

  render() {
    return this.state.fallo
      ? <p className="dashboard-error" role="status">No fue posible mostrar esta gráfica. Los demás indicadores siguen disponibles.</p>
      : this.props.children;
  }
}

import { Component, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { __ } from "./i18n/index";

export class ViewerBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="viewer-recovery">
        <section role="alert">
          <span className="overline">Anatomy Studio</span>
          <h1>{__("The viewer stopped responding.")}</h1>
          <p>
            {__(
              "Reload this view or open the male atlas with the default layers. Neither option clears saved study progress.",
            )}
          </p>
          <button className="primary" onClick={() => location.reload()}>
            <RotateCcw /> {__("Reload this view")}
          </button>
          <a href="?body=male">{__("Open the male atlas")}</a>
        </section>
      </main>
    );
  }
}

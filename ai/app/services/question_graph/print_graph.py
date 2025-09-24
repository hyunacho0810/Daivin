from .qgen_graph import _build_graph

def main():
    app = _build_graph()

    mermaid = app.get_graph().draw_mermaid()
    with open("qgen_graph.mmd", "w", encoding="utf-8") as f:
        f.write(mermaid)

if __name__ == "__main__":
    main()
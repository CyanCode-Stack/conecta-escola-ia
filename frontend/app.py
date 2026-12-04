"""Servidor de desenvolvimento do front-end; as regras de negócio ficam na API FastAPI."""

import os

from flask import Flask, render_template

app = Flask(__name__, template_folder="templates", static_folder="static")
API_BASE_URL = os.getenv("CONNECTA_API_BASE", "http://127.0.0.1:8000")


def render_page(template, active_page, page_title):
    return render_template(
        template,
        active_page=active_page,
        page_title=page_title,
        api_base_url=API_BASE_URL,
    )


@app.get("/")
def pagina_portaria():
    return render_page("portaria.html", "portaria", "Portaria")


@app.get("/historico")
def pagina_historico():
    return render_page("historico.html", "historico", "Histórico")


@app.get("/gestao")
def pagina_gestao():
    return render_page("gestao.html", "gestao", "Gestão escolar")


@app.get("/comunicados")
def pagina_comunicados():
    return render_page("comunicados.html", "comunicados", "Comunicados")


@app.get("/configuracoes")
def pagina_configuracoes():
    return render_page("configuracoes.html", "personalizacao", "Personalização")


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)

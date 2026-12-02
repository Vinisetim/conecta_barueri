import sys

# 1. Patch apresentacao.html
ap_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\templates\apresentacao\apresentacao.html"
with open(ap_path, "r", encoding="utf-8") as f:
    ap_content = f.read()

old_footer = """                    <div class="card-footer-ap">
                        <a href="{{ url_for('apresentacao.editar_apresentacao', id=ap.id) }}" class="btn-card-action" title="Editar no Criador">
                            <i class="bi bi-pencil-square"></i> Editar
                        </a>
                        <a href="{{ url_for('iniciar_apresentacao.iniciar_apresentacao') }}" class="btn-card-action secondary" title="Apresentar">
                            <i class="bi bi-play-fill"></i> Iniciar
                        </a>
                    </div>"""

new_footer = """                    <div class="card-footer-ap" style="display:flex; gap:6px;">
                        <a href="{{ url_for('apresentacao.visualizar_publico', id=ap.id) }}" target="_blank" class="btn-card-action secondary" style="background:#10b981; color:#fff; border:none; flex:1;" title="Visualizar Apresentação em Tela Cheia">
                            <i class="bi bi-play-fill"></i> Apresentar
                        </a>
                        <button type="button" class="btn-card-action" onclick="copiarLinkPublico(event, '{{ url_for('apresentacao.visualizar_publico', id=ap.id, _external=True) }}')" title="Copiar link de compartilhamento para visualização sem login" style="flex:0 0 auto; background:#eff6ff; color:#0052ff; border:1px solid #bfdbfe; padding:6px 10px;">
                            <i class="bi bi-share"></i>
                        </button>
                        <a href="{{ url_for('apresentacao.editar_apresentacao', id=ap.id) }}" class="btn-card-action" style="flex:1;" title="Editar no Criador">
                            <i class="bi bi-pencil-square"></i> Editar
                        </a>
                    </div>"""

assert old_footer in ap_content, "old_footer not found in apresentacao.html"
ap_content = ap_content.replace(old_footer, new_footer, 1)

# Add copiarLinkPublico script to bottom of apresentacao.html
script_addition = """
<script>
function copiarLinkPublico(event, url) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
            alert("Link de apresentação copiado com sucesso!\\n\\n" + url + "\\n\\nQualquer pessoa pode visualizar esta apresentação diretamente, sem necessidade de login.");
        }).catch(() => {
            prompt("Copie o link público de apresentação abaixo:", url);
        });
    } else {
        prompt("Copie o link público de apresentação abaixo:", url);
    }
}
</script>
{% endblock %}"""

assert "{% endblock %}" in ap_content, "{% endblock %} not found"
# replace last occurrence of {% endblock %}
idx = ap_content.rfind("{% endblock %}")
ap_content = ap_content[:idx] + script_addition

with open(ap_path, "w", encoding="utf-8") as f:
    f.write(ap_content)

print("apresentacao.html patched successfully!")


# 2. Patch admin_projetos.html
proj_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\templates\admin\admin_projetos.html"
with open(proj_path, "r", encoding="utf-8") as f:
    proj_content = f.read()

# Replace pasta presentation item actions
old_pasta_actions = """                                    <div class="d-flex align-items-center gap-1">
                                        <span class="pasta-badge-count">{{ ap.slides|length }} slides</span>
                                        <a href="{{ url_for('apresentacao.editar_apresentacao', id=ap.id) }}" class="btn btn-sm btn-light p-1 px-2 border" title="Editar Apresentação">
                                            <i class="bi bi-pencil" style="font-size: 10px;"></i>
                                        </a>"""

new_pasta_actions = """                                    <div class="d-flex align-items-center gap-1">
                                        <span class="pasta-badge-count">{{ ap.slides|length }} slides</span>
                                        <a href="{{ url_for('apresentacao.visualizar_publico', id=ap.id) }}" target="_blank" class="btn btn-sm btn-light p-1 px-2 border text-success" title="Apresentar em Modo Tela Cheia">
                                            <i class="bi bi-play-fill" style="font-size: 11px;"></i>
                                        </a>
                                        <button type="button" class="btn btn-sm btn-light p-1 px-2 border text-primary" onclick="copiarLinkPublico(event, '{{ url_for('apresentacao.visualizar_publico', id=ap.id, _external=True) }}')" title="Copiar link público sem login">
                                            <i class="bi bi-share" style="font-size: 10px;"></i>
                                        </button>
                                        <a href="{{ url_for('apresentacao.editar_apresentacao', id=ap.id) }}" class="btn btn-sm btn-light p-1 px-2 border" title="Editar Apresentação">
                                            <i class="bi bi-pencil" style="font-size: 10px;"></i>
                                        </a>"""

assert old_pasta_actions in proj_content, "old_pasta_actions not found in admin_projetos.html"
proj_content = proj_content.replace(old_pasta_actions, new_pasta_actions, 1)

# Replace Section 2 cards footer
old_sec2_footer = """                    <div class="card-footer-ap" style="display:flex; gap:8px;">
                        <a href="{{ url_for('apresentacao.editar_apresentacao', id=ap.id) }}" 
                           class="btn-card-action" style="background: #0052ff; color: white; border: none; flex:1;">
                            <i class="bi bi-pencil-square"></i> Editar Slides
                        </a>
                        <button type="button" class="btn-card-action btn-delete-apresentacao" data-id="{{ ap.id }}" data-nome="{{ ap.nome }}" onclick="excluirApresentacaoBtn(event, this)" style="background: #fff0f2; color: #e11d48; border: 1px solid #ffe4e6; flex: 0 0 auto;" title="Excluir Apresentação">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>"""

new_sec2_footer = """                    <div class="card-footer-ap" style="display:flex; gap:6px;">
                        <a href="{{ url_for('apresentacao.visualizar_publico', id=ap.id) }}" target="_blank" 
                           class="btn-card-action" style="background: #10b981; color: white; border: none; flex:1;" title="Apresentar em Modo Tela Cheia">
                            <i class="bi bi-play-fill"></i> Apresentar
                        </a>
                        <button type="button" class="btn-card-action" onclick="copiarLinkPublico(event, '{{ url_for('apresentacao.visualizar_publico', id=ap.id, _external=True) }}')" style="background: #eff6ff; color: #0052ff; border: 1px solid #bfdbfe; flex: 0 0 auto; padding: 6px 10px;" title="Copiar link de compartilhamento sem login">
                            <i class="bi bi-share"></i>
                        </button>
                        <a href="{{ url_for('apresentacao.editar_apresentacao', id=ap.id) }}" 
                           class="btn-card-action" style="background: #0052ff; color: white; border: none; flex:1;" title="Editar Slides">
                            <i class="bi bi-pencil-square"></i> Editar
                        </a>
                        <button type="button" class="btn-card-action btn-delete-apresentacao" data-id="{{ ap.id }}" data-nome="{{ ap.nome }}" onclick="excluirApresentacaoBtn(event, this)" style="background: #fff0f2; color: #e11d48; border: 1px solid #ffe4e6; flex: 0 0 auto;" title="Excluir Apresentação">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>"""

assert old_sec2_footer in proj_content, "old_sec2_footer not found in admin_projetos.html"
proj_content = proj_content.replace(old_sec2_footer, new_sec2_footer, 1)

# Add copiarLinkPublico script to bottom of admin_projetos.html
idx_proj = proj_content.rfind("{% endblock %}")
proj_content = proj_content[:idx_proj] + script_addition

with open(proj_path, "w", encoding="utf-8") as f:
    f.write(proj_content)

print("admin_projetos.html patched successfully!")

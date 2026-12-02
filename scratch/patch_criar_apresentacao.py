import sys

# 1. Update criar-apresentacao.css
css_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\static\css\apresentacao\criar-apresentacao.css"
with open(css_path, "r", encoding="utf-8") as f:
    css_content = f.read()

target_css = ".btn-editor-visualizar {"
addition_css = """.btn-editor-compartilhar {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 14px;
    background: #eff6ff;
    color: #0052ff;
    border: 1px solid #bfdbfe;
    border-radius: var(--radius-md);
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s ease;
}

.btn-editor-compartilhar:hover {
    background: #dbeafe;
    border-color: #93c5fd;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 82, 255, 0.12);
}

""" + target_css

assert target_css in css_content, "target_css not found"
css_content = css_content.replace(target_css, addition_css, 1)

with open(css_path, "w", encoding="utf-8") as f:
    f.write(css_content)

print("criar-apresentacao.css updated successfully!")

# 2. Update criar-apresentacao.html
html_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\templates\apresentacao\criar-apresentacao.html"
with open(html_path, "r", encoding="utf-8") as f:
    html_content = f.read()

old_header_actions = """        <div class="editor-header-actions">
            <button type="button" class="btn-editor-visualizar" id="btnVisualizar">
                <i class="bi bi-eye"></i>
                <span>Visualizar</span>
            </button>
            <button type="button" class="btn-editor-salvar" id="btnSalvar">
                <i class="bi bi-floppy"></i>
                <span>Salvar </span>
            </button>
        </div>"""

new_header_actions = """        <div class="editor-header-actions">
            <button type="button" class="btn-editor-compartilhar" id="btnCompartilhar" title="Copiar link de compartilhamento para visualização sem login">
                <i class="bi bi-share"></i>
                <span>Compartilhar</span>
            </button>
            <button type="button" class="btn-editor-visualizar" id="btnVisualizar">
                <i class="bi bi-eye"></i>
                <span>Visualizar</span>
            </button>
            <button type="button" class="btn-editor-salvar" id="btnSalvar">
                <i class="bi bi-floppy"></i>
                <span>Salvar </span>
            </button>
        </div>"""

assert old_header_actions in html_content, "old_header_actions not found"
html_content = html_content.replace(old_header_actions, new_header_actions, 1)

old_preview_actions = """        <div class="presentation-header-actions">
            <button type="button" id="btnPrevSlide" class="btn-ap-nav btn-ap-prev" title="Slide Anterior (Seta Esquerda)">
                <i class="bi bi-chevron-left"></i> Anterior
            </button>"""

new_preview_actions = """        <div class="presentation-header-actions">
            <button type="button" id="btnPreviewCompartilhar" class="btn-ap-nav" style="background:#eff6ff; color:#0052ff; border:1px solid #bfdbfe;" title="Copiar link de compartilhamento público (sem login)">
                <i class="bi bi-share"></i> Compartilhar
            </button>
            <button type="button" id="btnPrevSlide" class="btn-ap-nav btn-ap-prev" title="Slide Anterior (Seta Esquerda)">
                <i class="bi bi-chevron-left"></i> Anterior
            </button>"""

assert old_preview_actions in html_content, "old_preview_actions not found"
html_content = html_content.replace(old_preview_actions, new_preview_actions, 1)

with open(html_path, "w", encoding="utf-8") as f:
    f.write(html_content)

print("criar-apresentacao.html updated successfully!")

import sys

source_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\templates\apresentacao\criar-apresentacao.html"
with open(source_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update header actions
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

assert old_header_actions in content, "old_header_actions not found"
content = content.replace(old_header_actions, new_header_actions, 1)

# 2. Update preview modal header actions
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

assert old_preview_actions in content, "old_preview_actions not found"
content = content.replace(old_preview_actions, new_preview_actions, 1)

# 3. Add styling for .btn-editor-compartilhar in the style tag
style_target = ".btn-editor-visualizar {"
style_addition = """.btn-editor-compartilhar {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        border-radius: var(--radius-md);
        font-size: 0.9rem;
        font-weight: 600;
        cursor: pointer;
        background: #eff6ff;
        color: #0052ff;
        border: 1.5px solid #bfdbfe;
        transition: all 0.2s ease;
    }
    .btn-editor-compartilhar:hover {
        background: #dbeafe;
        border-color: #93c5fd;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0, 82, 255, 0.15);
    }
    """ + style_target

assert style_target in content, "style_target not found"
content = content.replace(style_target, style_addition, 1)

with open(source_path, "w", encoding="utf-8") as f:
    f.write(content)

print("criar-apresentacao.html updated with Compartilhar button successfully!")

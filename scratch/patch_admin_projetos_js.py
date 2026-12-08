import sys

js_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\static\js\admin_projetos.js"
with open(js_path, "r", encoding="utf-8") as f:
    content = f.read()

target = """                                <div style="display:flex; gap:6px;">
                                    <a href="${ap.editar_url}" class="btn btn-sm btn-primary rounded-3 px-3 d-inline-flex align-items-center gap-1" style="background: #0052ff; border:none;">
                                        <i class="bi bi-pencil-square"></i> Editar
                                    </a>"""

replacement = """                                <div style="display:flex; gap:6px;">
                                    <a href="/apresentacao/visualizar/${ap.id}" target="_blank" class="btn btn-sm btn-success rounded-3 px-2 d-inline-flex align-items-center gap-1" style="background: #10b981; border:none;" title="Apresentar em Modo Tela Cheia">
                                        <i class="bi bi-play-fill"></i> Apresentar
                                    </a>
                                    <button type="button" class="btn btn-sm btn-light border rounded-3 px-2 text-primary" onclick="copiarLinkPublico(event, '${window.location.origin}/apresentacao/visualizar/${ap.id}')" title="Copiar link público sem login">
                                        <i class="bi bi-share"></i>
                                    </button>
                                    <a href="${ap.editar_url}" class="btn btn-sm btn-primary rounded-3 px-3 d-inline-flex align-items-center gap-1" style="background: #0052ff; border:none;">
                                        <i class="bi bi-pencil-square"></i> Editar
                                    </a>"""

assert target in content, "target not found in admin_projetos.js"
content = content.replace(target, replacement, 1)

with open(js_path, "w", encoding="utf-8") as f:
    f.write(content)

print("admin_projetos.js patched successfully!")

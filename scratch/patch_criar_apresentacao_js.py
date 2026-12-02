import sys

js_path = r"C:\Users\Pichau\Downloads\TCC-20260902T233148Z-1-001\TCC\conecta_barueri\app\static\js\criar-apresentacao.js"
with open(js_path, "r", encoding="utf-8") as f:
    content = f.read()

target = """    if (btnVisualizar) {
        btnVisualizar.addEventListener("click", abrirModoApresentacao);
    }"""

addition = """    function copiarLinkCompartilhamentoPublico() {
        if (!apresentacaoId) {
            mostrarToastNotificacao("Por favor, salve a apresentação primeiro para gerar o link de compartilhamento público!");
            return;
        }
        const shareUrl = `${window.location.origin}/apresentacao/visualizar/${apresentacaoId}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareUrl).then(() => {
                mostrarToastNotificacao("Link de compartilhamento copiado! Qualquer pessoa pode visualizar a apresentação sem login.");
            }).catch(() => {
                prompt("Copie o link de compartilhamento público abaixo:", shareUrl);
            });
        } else {
            prompt("Copie o link de compartilhamento público abaixo:", shareUrl);
        }
    }

    const btnCompartilhar = document.getElementById("btnCompartilhar");
    if (btnCompartilhar) {
        btnCompartilhar.addEventListener("click", copiarLinkCompartilhamentoPublico);
    }

    const btnPreviewCompartilhar = document.getElementById("btnPreviewCompartilhar");
    if (btnPreviewCompartilhar) {
        btnPreviewCompartilhar.addEventListener("click", copiarLinkCompartilhamentoPublico);
    }

    window.copiarLinkCompartilhamentoPublico = copiarLinkCompartilhamentoPublico;
"""

replacement = addition + "\n" + target

assert target in content, "target not found"
content = content.replace(target, replacement, 1)

with open(js_path, "w", encoding="utf-8") as f:
    f.write(content)

print("criar-apresentacao.js patched successfully!")

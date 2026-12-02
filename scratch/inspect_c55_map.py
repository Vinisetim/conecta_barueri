import re

with open('scratch/c55_criar_utf8.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's find all occurrences of MAPA_LOCAIS_CATALOGO and renderSlideMap and syncMapaSidebar
idx = content.find("MAPA_LOCAIS_CATALOGO")
print("Index of MAPA_LOCAIS_CATALOGO:", idx)
if idx != -1:
    snippet = content[idx:idx+4000]
    with open('scratch/extracted_map_snippet.js', 'w', encoding='utf-8') as out:
        out.write(snippet)
    print("Wrote 4000 chars of snippet to scratch/extracted_map_snippet.js")

idx2 = content.find("function renderSlideMap")
print("Index of renderSlideMap:", idx2)
if idx2 != -1:
    snippet2 = content[idx2:idx2+6000]
    with open('scratch/extracted_render_map.js', 'w', encoding='utf-8') as out:
        out.write(snippet2)
    print("Wrote 6000 chars to scratch/extracted_render_map.js")

# Also look for btnAddPin and popup handlers
idx3 = content.find("btnAddPin")
print("Index of btnAddPin:", idx3)
if idx3 != -1:
    snippet3 = content[idx3-200:idx3+3000]
    with open('scratch/extracted_btn_pin.js', 'w', encoding='utf-8') as out:
        out.write(snippet3)
    print("Wrote snippet3 to scratch/extracted_btn_pin.js")

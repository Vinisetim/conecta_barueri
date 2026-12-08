# Pacote de serviços da aplicação Conecta Barueri
from app.services.cache_service import (
    DictObject,
    obter_pastas_usuario_cacheadas,
    limpar_cache_pastas_usuario,
    obter_templates_slides_cacheados,
    limpar_cache_templates,
    obter_indicadores_municipais_cacheados,
    limpar_cache_indicadores,
    get_user_pastas_cache_key
)

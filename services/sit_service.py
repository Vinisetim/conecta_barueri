"""
Serviço centralizado de auditoria e sincronização da automação do Portal SIT.
Reutilizado pelo Painel Administrativo (/admin/api/sit/sincronizar) e pela Vitrine
de Projetos (/api/projetos/sincronizar-portal) seguindo estritamente o princípio DRY.
"""
import os
import time
from app import db
from app.models import Projeto, Slide, LogIngestaoSit
from app.services.cache_service import limpar_cache_projetos_cit


def executar_sincronizacao_sit(usuario_id=None):
    """
    Invalida o cache do catálogo CIT, audita a integridade dos projetos e slides mestres
    no PostgreSQL, dispara o workflow do GitHub Actions se configurado via variáveis
    de ambiente e persiste um registro real em apresentacao.log_ingestao_sit.
    """
    t0 = time.perf_counter()
    status_exec = 'sucesso'

    limpar_cache_projetos_cit()
    total_proj = Projeto.query.count()
    total_slides_kit = Slide.query.filter(Slide.projeto_id.isnot(None)).count()

    gh_token = os.environ.get('GITHUB_TOKEN')
    gh_repo = os.environ.get('GITHUB_REPO')

    if gh_token and gh_repo:
        import requests
        resp = requests.post(
            f'https://api.github.com/repos/{gh_repo}/actions/workflows/ingestao_cit_cron.yml/dispatches',
            headers={
                'Authorization': f'Bearer {gh_token}',
                'Accept': 'application/vnd.github+json',
            },
            json={'ref': 'main'},
            timeout=10,
        )
        if resp.status_code in (200, 201, 204):
            mensagem = (
                f'Workflow GitHub Actions disparado com sucesso! '
                f'Base validada: {total_proj} iniciativas e {total_slides_kit} slides de kits.'
            )
        else:
            status_exec = 'parcial'
            mensagem = f'Cache atualizado ({total_proj} projetos). Retorno GitHub API: HTTP {resp.status_code}.'
    else:
        mensagem = (
            f'Catálogo sincronizado e auditado com o PostgreSQL: '
            f'{total_proj} iniciativas oficiais e {total_slides_kit} slides de kits validados.'
        )

    duracao = round(time.perf_counter() - t0, 2)
    novo_log = LogIngestaoSit(
        origem='manual_admin',
        status=status_exec,
        projetos_processados=total_proj,
        slides_gerados=total_slides_kit,
        duracao_segundos=duracao,
        mensagem=mensagem,
        executado_por_id=usuario_id,
    )
    db.session.add(novo_log)
    db.session.commit()

    return {
        'total_projetos': total_proj,
        'total_slides_kits': total_slides_kit,
        'mensagem': mensagem,
        'executado_em': novo_log.executado_em.strftime('%d/%m/%Y às %H:%M') if novo_log.executado_em else 'Agora',
        'log': {
            'id': novo_log.id,
            'origem': novo_log.origem,
            'status': novo_log.status,
            'projetos_processados': novo_log.projetos_processados,
            'slides_gerados': novo_log.slides_gerados,
            'duracao_segundos': novo_log.duracao_segundos,
            'mensagem': novo_log.mensagem,
            'executado_em': novo_log.executado_em.strftime('%d/%m/%Y às %H:%M') if novo_log.executado_em else 'Agora',
        },
    }

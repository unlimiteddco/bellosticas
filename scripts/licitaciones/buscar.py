#!/usr/bin/env python3
"""Buscador de licitaciones de web, aplicaciones, migraciones, marca y comunicación.

Lee las fuentes oficiales, se queda con Aragón, Navarra y provincias cercanas,
clasifica por tema y escribe en la carpeta de salida datos.json (un anuncio por línea)
y meta.json (fecha y cobertura), que son los que lee pagina/index.html.

    python3 -I buscar.py --salida CARPETA [--meses 3] [--dias-boe 60] [--cache DIR] [--revision revision.json]

Solo usa la biblioteca estándar y el comando curl. Fuentes:
  · PLACSP 643   licitaciones de los perfiles alojados en la Plataforma (Aragón, Estado, ayuntamientos)
  · PLACSP 1044  plataformas autonómicas agregadas (Navarra, La Rioja, Cataluña, Euskadi…)
  · PLACSP 1143  contratos menores (solo se publican ya adjudicados: dicen quién compra)
  · PLACSP 1403  consultas preliminares de mercado (avisan antes de la licitación)
  · BOE          sección V.A de cada día
"""
import argparse, datetime as D, json, os, re, subprocess, sys, time, unicodedata, zipfile
import xml.etree.ElementTree as ET
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

HOSTS = ['https://contrataciondelsectorpublico.gob.es', 'https://contrataciondelestado.es']
BOE = 'https://www.boe.es'
MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()

# ---------------------------------------------------------------- territorio
NUTS = {'ES241': 'Huesca', 'ES242': 'Teruel', 'ES243': 'Zaragoza', 'ES24': 'Aragón', 'ES220': 'Navarra', 'ES22': 'Navarra',
        'ES230': 'La Rioja', 'ES23': 'La Rioja', 'ES417': 'Soria', 'ES513': 'Lleida', 'ES514': 'Tarragona', 'ES522': 'Castellón',
        'ES424': 'Guadalajara', 'ES423': 'Cuenca', 'ES211': 'Álava', 'ES212': 'Gipuzkoa'}
CP = {'22': 'Huesca', '44': 'Teruel', '50': 'Zaragoza', '31': 'Navarra', '26': 'La Rioja', '42': 'Soria', '25': 'Lleida',
      '43': 'Tarragona', '12': 'Castellón', '19': 'Guadalajara', '16': 'Cuenca', '01': 'Álava', '20': 'Gipuzkoa'}
ARAGON = {'Huesca', 'Teruel', 'Zaragoza', 'Aragón'}
RX_LUGAR = re.compile(r'CountrySubentityCode[^>]*>ES(24|22|23|417|51[34]|522|42[34]|21[12])|PostalZone>\s*(22|44|50|31|26|42|25|43|12|19|16|01|20)\d{3}|Arag[oó]n|ARAG[OÓ]N')

def zona(p): return 'Aragón' if p in ARAGON else 'Navarra' if p == 'Navarra' else 'Cerca'

# ---------------------------------------------------------------- temas
def plano(s): return ''.join(c for c in unicodedata.normalize('NFD', s or '') if unicodedata.category(c) != 'Mn').lower()
TEMAS = {
 'Web': r'pagin\w* web|sitios? web|portal(es)? (web|de internet|turistic|institucional|de transparencia|de datos)|\bwebs?\b|sede electronica|comercio electronico|e-?commerce|tienda (online|virtual)|intranet|\bcms\b|wordpress|drupal|liferay|\bseo\b|lloc web|pagina web|webgun|accesibilidad (web|digital)',
 'Aplicaciones': r'\bapps?\b|aplicacion\w* (movil|informatic|web|de gestion|para|corporativ|del?(?! (herbicid|imprimac|pintura|barni|tratamiento|producto|riego|abono|mortero|resina|asfalt|tecnicas|metodo|criterio|los tributos|las? (ley|regla|norma|ordenanza))))|aplicacio\w* (mobil|informatic|web)|(desarrollo|construccion|implantacion|creacion|diseno|evolucion)\b.{0,45}(software|aplicacion|plataforma|herramienta|sistema de (gestion|informacion))|software|plataforma (digital|web|online|tecnologic|informatic|de gestion|de formacion|virtual)|herramienta (digital|informatic|web|tecnologic)|sistemas? (informatic|de informacion)|desarrollo (informatic|tecnologic|web)|chatbot|asistente virtual|inteligencia artificial|automatizacion de proc|transformacion digital|digitalizacion|solucion(es)? (digital|informatic|tecnologic)\w*|programas? informatic|servicios? informatic|serveis? informatic|programari|informatika|aplikazio',
 'CRM y gestión': r'\bcrm\b|\berp\b|gestion de (clientes|expedientes|citas|reservas|socios|relaciones)|gestor (documental|de expedientes|de contenidos)|gestion documental|cita previa|venta de entradas|ticketing|reservas? online',
 'Migraciones y datos': r'migracion|migracio\b|interoperabilidad|bases? de datos|integracion de (datos|sistemas|aplicac)|mantenimiento (evolutivo|adaptativo|correctivo.{0,20}(aplicac|software|web|sistema de inf))|evolutivo|cuadro de mando|business intelligence|datos abiertos|visor (cartografic|web|gis)|\bsig\b|\bgis\b',
 'Marca y diseño': r'identidad (visual|corporativa|grafica|de marca)|imagen (corporativa|grafica|de marca)|branding|\bmarca\b(?!:)|disen\w* (grafic|editorial|de (la )?(imagen|campana|marca|cartel|folleto|publicac|material))|disseny (grafic|i maquet)|logotipo|maquetacion|maquetacio\b|creatividad|cartel(eria)?\b|material(es)? (grafic|divulgativ|promocional)|diseinu grafiko',
 'Comunicación': r'redes sociales|xarxes socials|sare sozial|community manager|marketing|marqueting|(campana|campanya)\w* (de |del |d.)?(publicit|comunicac|promoc|sensibili|informativ|divulga|concienc|difus|market|institucional|imagen)|(plan|estrategia|servicios?|serveis?|gabinete|asistencia|actuaciones|acciones|labores|materiales?|agencia|contenidos?) (de|en|d.) ?comunicaci|divulgacion|contenidos? digital|comunicacion (digital|externa|institucional|corporativa|y difusion|estrategic)|servicios? de publicidad|publicidad (institucional|digital|y )|plan de medios|promocion (turistic|digital|economica|comercial)|boletin digital|newsletter',
 'Audiovisual y multimedia': r'\bvideos?\b|audiovisual|multimedia|fotografi|realidad (virtual|aumentada)|interactiv|museografi|streaming|podcast|visita virtual|ikus-entzunezko|animacion (2d|3d)|infografi|grabacion.{0,40}(edicion|difusion|emision|video|pleno)|retransmision|difusion televis|contenidos? (educativ|formativ|e-?learning)\w*.{0,20}(online|digital|virtual)|e-?learning|moodle|aula virtual',
}
RX = {k: re.compile(v) for k, v in TEMAS.items()}
CPV = [('7241', 'Web'), ('72413', 'Web'), ('72212', 'Aplicaciones'), ('72230', 'Aplicaciones'), ('72240', 'Aplicaciones'), ('7220', 'Aplicaciones'), ('7221', 'Aplicaciones'), ('7223', 'Aplicaciones'), ('7224', 'Aplicaciones'),
       ('7226', 'Aplicaciones'), ('7222', 'Aplicaciones'), ('7232', 'Migraciones y datos'), ('7231', 'Migraciones y datos'), ('79822', 'Marca y diseño'), ('79823', 'Marca y diseño'), ('7993', 'Marca y diseño'), ('7934', 'Comunicación'), ('79413', 'Comunicación'), ('79416', 'Comunicación'),
       ('72', 'Aplicaciones'), ('4800', 'Aplicaciones'), ('481', 'Aplicaciones'), ('482', 'Aplicaciones'), ('483', 'Aplicaciones'), ('484', 'Aplicaciones'), ('486', 'Migraciones y datos'), ('489', 'Aplicaciones'), ('9211', 'Audiovisual y multimedia'), ('9222', 'Audiovisual y multimedia'), ('7996', 'Audiovisual y multimedia')]
# Señales de que el anuncio usa las palabras pero el trabajo es otro.
RX_FUERA = re.compile(r'telefon|fibra optica|cableado|impresora|fotocopia|reprografi|equipamiento informatic|equipos? informatic|ordenador|portatil|servidor(es)?\b|cabina|almacenamiento|cortafuegos|firewall|antivirus|ciberseguridad|\bsoc\b|electromedic|radiolog|climatiz|ascensor|limpieza|vigilancia|videovigilancia|camaras de|obras? de|obra civil|carretera|abastecimiento|depuradora|alumbrado|fotovolta|vehicul|catering|transporte escolar|seguro|marcapas|quirurgic|reactivos|sala de prensa.*obra|pantallas? led|suministro e instalacion|megafonia|audioguia.*suministro|proyecto basico|direccion facultativa|eficiencia energetica|maquinaria|video ?portero|videoconferencia|videolaringo|endoscop')
RX_LICENCIA = re.compile(r'(suministro|renovacion|adquisicion|suscripcion|compra).{0,60}licencia|licencias? (de )?(uso|software|microsoft|oracle|adobe|autocad|vmware)|derechos de uso|mantenimiento (y soporte )?de licencias|soporte (y mantenimiento )?(de|del) (la|las|los)? ?licencia')

def temas(texto, cpvs):
    p = plano(texto); t = [k for k, r in RX.items() if r.search(p)]; por_texto = bool(t)
    for pre, k in CPV:
        if k not in t and any(c.startswith(pre) for c in cpvs): t.append(k)
    dudas = []
    if RX_FUERA.search(p): dudas.append('fuera')
    if RX_LICENCIA.search(p): dudas.append('licencias')
    if t and not por_texto: dudas.append('solo-cpv')
    return t, dudas

def encaje(d):
    """Primera criba automática: 'si', 'socio' o 'no'. La revisión a mano (revision.json) manda sobre esto."""
    v = d.get('ve') or d.get('base') or 0
    if {'fuera', 'licencias'} & set(d['dudas']) or d.get('reservado') or v > 400000: return 'no'
    if d.get('tipo') == '1' and not RX_SERV.search(plano(d['titulo'])): return 'no'
    if d.get('proc') in ('Negociado sin publicidad', 'Derivado de acuerdo marco', 'Basado en un sistema dinámico'): return 'no'
    return 'socio' if v > 100000 or 'solo-cpv' in d['dudas'] else 'si'
RX_SERV = re.compile(r'desarrollo|implantacion|diseno|servicio|campana|web')

# ---------------------------------------------------------------- XML de la Plataforma
def ln(t): return t.rsplit('}', 1)[-1]
def ruta(e, *n):
    r = [e]
    for x in n: r = [c for y in r for c in y if ln(c.tag) == x]
    return r
def hondo(e, n): return [x for x in e.iter() if ln(x.tag) == n]
def tx(l): return ' '.join((l[0].text or '').split()) if l else ''
def num(s):
    try: return round(float(s), 2)
    except ValueError: return None
PROC = {'1': 'Abierto', '2': 'Restringido', '3': 'Negociado sin publicidad', '4': 'Negociado con publicidad', '5': 'Diálogo competitivo', '6': 'Contrato menor', '7': 'Derivado de acuerdo marco',
        '8': 'Concurso de proyectos', '9': 'Abierto simplificado', '10': 'Asociación para la innovación', '12': 'Basado en un sistema dinámico', '13': 'Licitación con negociación', '100': 'Normas internas', '999': 'Otro'}
ESTADO = {'PRE': 'previa', 'PUB': 'abierta', 'EV': 'evaluacion', 'ADJ': 'adjudicada', 'RES': 'resuelta', 'ANUL': 'anulada'}

def leer(e, fuente):
    d = {'id': tx(ruta(e, 'id')).rsplit('/', 1)[-1], 'fuente': fuente, 'titulo': tx(ruta(e, 'title')), 'actualizado': tx(ruta(e, 'updated'))}
    l = ruta(e, 'link'); d['enlace'] = l[0].get('href') if l else ''
    s = [x for x in e if ln(x.tag) in ('ContractFolderStatus', 'PreliminaryMarketConsultationStatus')]
    if not s: return None
    s = s[0]
    d['exp'] = tx(ruta(s, 'ContractFolderID')) or tx(hondo(s, 'PreliminaryMarketConsultationID'))
    d['estado'] = ESTADO.get(tx(ruta(s, 'ContractFolderStatusCode')), tx(ruta(s, 'ContractFolderStatusCode')) or tx(hondo(s, 'PreliminaryMarketConsultationStatusCode')))
    lp = ruta(s, 'LocatedContractingParty'); jer = []; cp = ''
    if lp:
        d['organo'] = tx(ruta(lp[0], 'Party', 'PartyName', 'Name')); jer = [(x.text or '').strip() for x in hondo(lp[0], 'Name')]
        cp = tx(ruta(lp[0], 'Party', 'PostalAddress', 'PostalZone')); d['ciudad'] = tx(ruta(lp[0], 'Party', 'PostalAddress', 'CityName'))
        d['correo'] = tx(ruta(lp[0], 'Party', 'Contact', 'ElectronicMail'))
    if s.tag.endswith('ConsultationStatus'):
        d['estado'] = 'consulta'; f = tx(ruta(s, 'LimitDate'))
        if f: d['fin'] = f
    nuts = []; obj = ''; pp = ruta(s, 'ProcurementProject') or hondo(s, 'ProcurementProject')
    if pp:
        p = pp[0]; obj = tx(ruta(p, 'Name')); d['tipo'] = tx(ruta(p, 'TypeCode'))
        d['ve'] = num(tx(ruta(p, 'BudgetAmount', 'EstimatedOverallContractAmount'))); d['base'] = num(tx(ruta(p, 'BudgetAmount', 'TaxExclusiveAmount')))
        nuts = [(x.text or '').strip() for x in hondo(p, 'CountrySubentityCode')]
        q = ruta(p, 'PlannedPeriod', 'DurationMeasure')
        if q: d['meses'] = {'MON': 1, 'ANN': 12, 'DAY': 1 / 30}.get(q[0].get('unitCode'), 1) * (num(tx(q)) or 0); d['meses'] = round(d['meses'], 1)
    lotes = [tx(ruta(x, 'ProcurementProject', 'Name')) for x in ruta(s, 'ProcurementProjectLot')]
    if len(lotes) > 1: d['lotes'] = lotes[:30]
    d['cpv'] = sorted({(x.text or '').strip() for x in hondo(s, 'ItemClassificationCode')})
    prov = next((NUTS[n[:k]] for n in nuts for k in (5, 4) if n[:k] in NUTS), None) or CP.get(cp[:2])
    if prov in (None, 'Aragón') and CP.get(cp[:2]) in ARAGON: prov = CP[cp[:2]]
    if not prov and any('ARAGON' in plano(j).upper() for j in jer): prov = 'Aragón'
    if not prov: return None
    d['prov'], d['zona'] = prov, zona(prov)
    if obj and obj not in d['titulo'] and d['titulo'] not in obj: d['objeto'] = obj
    t = ruta(s, 'TenderingProcess')
    if t:
        c = tx(ruta(t[0], 'ProcedureCode')); d['proc'] = PROC.get(c, c)
        f = tx(ruta(t[0], 'TenderSubmissionDeadlinePeriod', 'EndDate')); h = tx(ruta(t[0], 'TenderSubmissionDeadlinePeriod', 'EndTime'))
        if f: d['fin'] = f + ('T' + h[:5] if h else '')
        if tx(ruta(t[0], 'ContractingSystemCode')) in ('3', '4'): d['dinamico'] = True
    pub = sorted(x.text for n in ruta(s, 'ValidNoticeInfo') for x in hondo(n, 'IssueDate') if x.text)
    d['publicado'] = pub[0] if pub else d['actualizado'][:10]
    r = ruta(s, 'TenderResult')
    if r and d['estado'] in ('adjudicada', 'resuelta'):
        g = [tx(ruta(x, 'WinningParty', 'PartyName', 'Name')) for x in r]; imp = [num(tx(ruta(x, 'AwardedTenderedProject', 'LegalMonetaryTotal', 'TaxExclusiveAmount'))) or 0 for x in r]
        d['ganador'] = '; '.join(dict.fromkeys(x for x in g if x))[:160]; d['importe'] = round(sum(imp), 2) or None
        n = [tx(ruta(x, 'ReceivedTenderQuantity')) for x in r]; d['ofertas'] = next((int(x) for x in n if x.isdigit()), None)
        d['fecha'] = max((tx(ruta(x, 'AwardDate')) for x in r), default='')
    for etq, k in (('LegalDocumentReference', 'pcap'), ('TechnicalDocumentReference', 'ppt')):
        u = [tx(hondo(x, 'URI')) for x in s if ln(x.tag) == etq]
        if u and u[0].startswith('https://'): d[k] = u[0]
    tt = ruta(s, 'TenderingTerms')
    if tt:
        cr = [(tx(ruta(c, 'Description')), num(tx(ruta(c, 'WeightNumeric')))) for c in hondo(tt[0], 'AwardingCriteria')]
        if cr: d['criterios'] = [[a[:90], b] for a, b in cr if a][:12]
        so = [tx(ruta(c, 'Description')) for q in hondo(tt[0], 'TendererQualificationRequest') for c in q if ln(c.tag) in ('TechnicalEvaluationCriteria', 'FinancialEvaluationCriteria')]
        so = [x for x in dict.fromkeys(so) if x]
        if so: d['solvencia'] = [x[:420] for x in so][:4]
        if hondo(tt[0], 'ReservedContract') or 'centro especial de empleo' in plano(' '.join(so)): d['reservado'] = True
    d['temas'], d['dudas'] = temas(' · '.join([d['titulo'], obj] + lotes), d['cpv'])
    return d if d['temas'] else None

def fichero(a):
    """Lee un .atom de un zip. Mira el texto antes de interpretar el XML: así tarda segundos en vez de minutos."""
    z, n, fuente = a; out = {}; tot = err = 0; borrados = {}
    b = zipfile.ZipFile(z).read(n).decode('utf8', 'replace'); i = b.find('<entry>'); cab = b[b.find('<feed'):b.find('>', b.find('<feed')) + 1]
    for m in re.finditer(r'<at:deleted-entry([^>]*)>', b):
        r = re.search(r'ref="[^"]*/(\d+)"', m[1]); w = re.search(r'when="([^"]+)"', m[1])
        if r and w: borrados[r[1]] = max(w[1], borrados.get(r[1], ''))
    for e in b[i:].split('<entry>')[1:] if i >= 0 else []:
        tot += 1
        if not RX_LUGAR.search(e): continue
        try: d = leer(ET.fromstring(cab + '<entry>' + e[:e.rfind('</entry>') + 8] + '</feed>')[0], fuente)
        except ET.ParseError: err += 1; continue
        if d and (d['id'] not in out or out[d['id']]['actualizado'] < d['actualizado']): out[d['id']] = d
    return out, tot, err, borrados

# ---------------------------------------------------------------- descargas
def curl(url, dest, limite, extra=()):
    r = subprocess.run(['curl', '-sL', '--compressed', '-m', str(limite), '-o', dest, '-w', '%{http_code}', *extra, url], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else 'fallo %s' % r.returncode
def sano(p):
    try: return zipfile.is_zipfile(p) and zipfile.ZipFile(p).testzip() is None
    except Exception: return False
def bajar(a):
    ruta_, nombre, cache, fresco = a; p = os.path.join(cache, nombre)
    if os.path.exists(p) and zipfile.is_zipfile(p) and (not fresco or time.time() - os.path.getmtime(p) < 6 * 3600): return p, 'en caché'
    for i in range(5):  # el servidor puede ir a 50 KB/s: se corta solo si se para, no por tardar
        t = p + '.parte'; c = curl(HOSTS[i % 2] + '/sindicacion/' + ruta_ + '/' + nombre, t, 5400, ('--speed-limit', '3000', '--speed-time', '60'))
        if sano(t): os.replace(t, p); return p, 'descargado'
        time.sleep(2 + 3 * i)
    return (p, 'copia anterior') if sano(p) else (None, 'NO DISPONIBLE (%s)' % c)

# ---------------------------------------------------------------- BOE
def boe_dia(a):
    dia, cache = a; p = os.path.join(cache, 'boe-%s.json' % dia)
    if D.date(int(dia[:4]), int(dia[4:6]), int(dia[6:])).weekday() == 6: return dia, [], 'sin BOE'  # los domingos no hay
    if not (os.path.exists(p) and os.path.getsize(p) > 500):
        for i in range(10):  # el BOE responde en un segundo o corta la conexión: mejor plazo corto y más intentos
            c = curl('%s/datosabiertos/api/boe/sumario/%s' % (BOE, dia), p, 9, ('-H', 'Accept: application/json'))
            if c == '404': return dia, [], 'sin BOE'
            if c == '200': break
            time.sleep(.5)
        else: return dia, [], 'NO DISPONIBLE'
    try: dd = json.load(open(p, encoding='utf8'))['data']['sumario']['diario']
    except Exception: return dia, [], 'sin BOE'
    its = []
    def anda(x):
        if isinstance(x, dict):
            if 'identificador' in x and 'titulo' in x: its.append(x)
            else: [anda(v) for v in x.values()]
        elif isinstance(x, list): [anda(v) for v in x]
    for di in dd:
        se = di['seccion']; anda([s for s in (se if isinstance(se, list) else [se]) if s['codigo'] == '5A'])
    return dia, its, 'ok'
def boe_anuncio(a):
    it, dia, cache = a; p = os.path.join(cache, it['identificador'] + '.xml')
    if not (os.path.exists(p) and os.path.getsize(p) > 300):
        for i in range(10):
            if curl(it['url_xml'], p, 6) == '200': break
            time.sleep(.5)
        else: return 'fallo'
    s = open(p, encoding='utf8', errors='replace').read(); t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s)); m = re.match(r'Anuncio de licitación de: (.*?)\. Objeto: (.*?)\. Expediente: (.*?)\.?$', it['titulo'])
    if not m: return None
    nuts = re.findall(r'\bES\d{2,3}\b', t); cp = re.search(r'Código Postal: ?(\d{2})\d{3}', t)
    prov = next((NUTS[n] for n in reversed(nuts) if n in NUTS), None) or (CP.get(cp[1]) if cp else None)
    cpv = re.findall(r'\b(\d{8})\b', t); tm, du = temas(m[2], cpv)
    f = re.search(r'Plazo para la recepción de ofertas[^:]*: ?(?:Hasta las )?(\d{1,2}:\d{2})?.{0,20}?(\d{1,2}) de (\w+) de (\d{4})', t)
    v = re.search(r'Valor estimado: ?([\d.]+,\d{2})', t); mes = MES
    d = {'id': it['identificador'], 'fuente': 'BOE', 'titulo': m[2], 'organo': m[1], 'exp': m[3], 'estado': 'abierta', 'enlace': it['url_html'], 'boe': it['url_html'], 'prov': prov, 'temas': tm, 'dudas': du, 'cpv': sorted(set(cpv))[:8],
         'publicado': '%s-%s-%s' % (dia[:4], dia[4:6], dia[6:]), 'actualizado': dia, 've': float(v[1].replace('.', '').replace(',', '.')) if v else None}
    if f and f[3] in mes: d['fin'] = '%s-%02d-%02d' % (f[4], mes.index(f[3]) + 1, int(f[2])) + ('T%05s' % f[1].zfill(5) if f[1] else '')
    if prov: d['zona'] = zona(prov)
    return d
def clave(s): return re.sub(r'[^a-z0-9]', '', plano(s))

# ---------------------------------------------------------------- principal
def main():
    a = argparse.ArgumentParser(description='Busca licitaciones de web, aplicaciones, migraciones, marca y comunicación.')
    a.add_argument('--salida', default='.'); a.add_argument('--meses', type=int, default=3); a.add_argument('--dias-boe', type=int, default=60)
    a.add_argument('--cache', default=os.path.expanduser('~/.cache/licitaciones')); a.add_argument('--revision', default='revision.json', help='opiniones revisadas a mano: {id: [encaje, nota]}'); a.add_argument('--previo', help='carpeta con el datos.json y el meta.json de la vez anterior: baja solo lo publicado desde entonces y lo suma'); a.add_argument('--hoy', help='AAAA-MM-DD, para pruebas')
    o = a.parse_args(); os.makedirs(o.cache, exist_ok=True); hoy = D.date.fromisoformat(o.hoy) if o.hoy else D.date.today(); ini = time.time()
    antes = []; desde = None
    if o.previo:
        antes = json.load(open(os.path.join(o.previo, 'datos.json'), encoding='utf8')); desde = D.date.fromisoformat(json.load(open(os.path.join(o.previo, 'meta.json'), encoding='utf8'))['cuando'][:10])
        # Cinco días de margen: los paquetes y el BOE pueden llegar tarde.
        ini_lec = desde - D.timedelta(5); o.meses = (hoy.year - ini_lec.year) * 12 + hoy.month - ini_lec.month + 1; o.dias_boe = (hoy - ini_lec).days + 1
    meses = []; y, m = hoy.year, hoy.month
    for _ in range(o.meses): meses.append('%d%02d' % (y, m)); y, m = (y, m - 1) if m > 1 else (y - 1, 12)
    # El primer día del mes el paquete nuevo puede no existir aún; el anterior sigue cambiando unos días.
    fresco = lambda k: k == meses[0] or (len(meses) > 1 and k == meses[1] and hoy.day <= 5)
    tar = [(r, n % k, o.cache, fresco(k)) for k in meses for r, n in (('sindicacion_643', 'licitacionesPerfilesContratanteCompleto3_%s.zip'), ('sindicacion_1044', 'PlataformasAgregadasSinMenores_%s.zip'), ('sindicacion_1143', 'contratosMenoresPerfilesContratantes_%s.zip'))]
    tar.append(('sindicacion_1403', 'CPM_SectorPublico_%d.zip' % hoy.year, o.cache, True))
    with ThreadPoolExecutor(5) as p: baj = list(p.map(bajar, tar))
    est = {}; trab = []; F = {'643': 'Plataforma', '1044': 'Portal autonómico', '1143': 'Contrato menor', '1403': 'Consulta previa'}
    for t, (z, e) in zip(tar, baj):
        est[t[1]] = e; print('  %-62s %s' % (t[1], e), file=sys.stderr)
        if z: trab += [(z, n, F[t[0].split('_')[1]]) for n in zipfile.ZipFile(z).namelist() if n.endswith('.atom')]
    todo = {}; tot = err = 0; borr = {}
    with ProcessPoolExecutor() as p:
        for out, n, x, bo in p.map(fichero, trab):
            tot += n; err += x
            for k, v in bo.items(): borr[k] = max(v, borr.get(k, ''))
            for k, d in out.items():
                k = d['fuente'] + k
                if k not in todo or todo[k]['actualizado'] < d['actualizado']: todo[k] = d
    todo = {k: d for k, d in todo.items() if borr.get(d['id'], '') <= d['actualizado']}
    print('  %d anuncios leídos, %d ilegibles, %d de la zona y los temas (%.0f s)' % (tot, err, len(todo), time.time() - ini), file=sys.stderr)
    leidos = {d['id']: d for d in todo.values()}; caduca = (hoy - D.timedelta(120)).isoformat(); previas = {d['id'] for d in antes}
    for d in antes:
        n = leidos.get(d['id'])
        if n: d.get('boe') and n.setdefault('boe', d['boe'])
        elif d['id'] not in borr and not (d['estado'] in ('adjudicada', 'resuelta', 'consulta cerrada') and d.get('actualizado', desde.isoformat()) < caduca): todo['A' + d['id']] = d
    dias = [(hoy - D.timedelta(i)).strftime('%Y%m%d') for i in range(o.dias_boe)]
    with ThreadPoolExecutor(8) as p: su = list(p.map(boe_dia, [(d, o.cache) for d in dias]))
    malos = [d for d, _, e in su if e == 'NO DISPONIBLE']; its = [(i, d, o.cache) for d, l, _ in su for i in l if i['titulo'].startswith('Anuncio de licitación')]; cand = [x for x in its if temas(x[0]['titulo'], [])[0]]
    with ThreadPoolExecutor(16) as p: an = list(p.map(boe_anuncio, cand))
    perdidos = an.count('fallo'); an = [d for d in an if d != 'fallo']; porexp = {}
    for d in todo.values(): porexp.setdefault(clave(d.get('exp', '')), []).append(d)
    nb = nu = 0; suelto = '1 anuncio' if perdidos == 1 else '%d anuncios' % perdidos
    for d in an:
        if not d or not d['prov'] or not d['temas']: continue
        nb += 1; g = [x for x in porexp.get(clave(d['exp']), []) if x['zona'] == d['zona']]
        if g: [x.__setitem__('boe', d['boe']) for x in g]
        else: todo['BOE' + d['id']] = d; nu += 1
    est['BOE'] = '%d días, %d anuncios, %d de la zona y los temas, %d solo en el BOE%s' % (len(dias), len(its), nb, nu, ' · SIN LEER: ' + ', '.join(malos + [suelto] * bool(perdidos)) if malos or perdidos else '')
    print('  BOE: ' + est['BOE'], file=sys.stderr)
    ahora = max(hoy.isoformat() + 'T00:00', D.datetime.now().isoformat()[:16] if not o.hoy else '')
    for d in todo.values():
        if d['estado'] in ('abierta', 'consulta') and d.get('fin') and (d['fin'] if 'T' in d['fin'] else d['fin'] + 'T23:59') < ahora: d['estado'] = 'cerrada' if d['estado'] == 'abierta' else 'consulta cerrada'
        for k in [k for k, v in d.items() if v in (None, '', [])]: del d[k]
    rev = {}
    if o.revision and os.path.exists(o.revision): rev = json.load(open(o.revision, encoding='utf8'))
    for d in todo.values():
        if d['id'] not in previas or d['id'] in leidos: d['encaje'] = encaje(d | {'dudas': d.get('dudas', [])})
        if d['id'] in rev: d['encaje'], d['nota'], d['revisada'] = rev[d['id']][0], rev[d['id']][1], True
    L = sorted(todo.values(), key=lambda d: (d.get('fin', '9'), d['id']))
    VER = ('abierta', 'previa', 'consulta', 'consulta cerrada', 'adjudicada', 'resuelta')
    CAMPOS = 'id titulo organo prov zona temas estado encaje nota revisada fin publicado actualizado fecha ve base importe ganador ofertas proc exp enlace pcap ppt boe solvencia criterios lotes fuente'.split()
    W = [{k: d[k] for k in CAMPOS if k in d} for d in L if d['estado'] in VER and not (d['estado'] in ('adjudicada', 'resuelta') and (d['encaje'] == 'no' or not d.get('importe')))]
    for d in W:
        if d['estado'] in ('adjudicada', 'resuelta', 'consulta cerrada'): d['actualizado'] = d.get('actualizado', hoy.isoformat())[:10]
        else: d.pop('actualizado', None)
        if d['estado'] in ('adjudicada', 'resuelta'): [d.pop(k, None) for k in ('solvencia', 'criterios', 'lotes', 'pcap', 'ppt', 've', 'base')]
    os.makedirs(o.salida, exist_ok=True); falta = [k for k, v in est.items() if v.startswith('NO DISP')] + ['BOE del ' + x for x in malos] + [suelto + ' del BOE'] * bool(perdidos)
    with open(os.path.join(o.salida, 'datos.json'), 'w', encoding='utf8') as f: f.write('[\n' + ',\n'.join(json.dumps(d, ensure_ascii=False, separators=(',', ':')) for d in W) + '\n]\n')
    lapso = 'desde el %d de %s' % (ini_lec.replace(day=1).day, MES[ini_lec.month - 1]) if antes else 'de los últimos %d meses' % o.meses
    pie = 'Se han leído %s anuncios %s en la Plataforma de Contratación del Sector Público y en los portales autonómicos que vuelcan en ella, y %s anuncios del BOE de los últimos %d días. Cercanías: La Rioja, Soria, Lleida, Tarragona, Castellón, Guadalajara, Cuenca, Álava y Gipuzkoa.' % (format(tot, ',').replace(',', '.'), lapso, format(len(its), ',').replace(',', '.'), o.dias_boe)
    if falta: pie += ' No se ha podido leer: ' + ', '.join(falta) + '.'
    with open(os.path.join(o.salida, 'meta.json'), 'w', encoding='utf8') as f: json.dump({'cuando': D.datetime.now(D.timezone.utc).isoformat(timespec='seconds'), 'pie': pie}, f, ensure_ascii=False)
    from collections import Counter
    print(json.dumps({'fuentes': est, 'leidos': tot, 'ilegibles': err, 'publicados': len(W), 'abiertas': dict(Counter(d['zona'] for d in L if d['estado'] == 'abierta')), 'estados': dict(Counter(d['estado'] for d in L)), 'por_revisar': [{k: d[k] for k in 'id estado encaje titulo organo prov fin ve enlace pcap ppt'.split() if k in d} for d in L if d['estado'] in ('abierta', 'previa', 'consulta') and not d.get('revisada') and (d['id'] not in previas or d['encaje'] != 'no')], 'segundos': round(time.time() - ini)}, ensure_ascii=False, indent=1))
    if any(v.startswith('NO DISP') for v in est.values()) or malos or perdidos: sys.exit(3)
if __name__ == '__main__': main()

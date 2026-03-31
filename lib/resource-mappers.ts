import {
  ApiRecord,
  formatDateTime,
  getBoolean,
  getDate,
  getNumber,
  getRecord,
  getString,
} from "@/lib/api"

export interface NaipeItem {
  [key: string]: unknown
  id: string
  nome: string
  descricao: string
  membros: number
  cor: string
  borderColor: string
  textColor: string
  instrumentos?: number
}

export interface InstrumentoItem {
  [key: string]: unknown
  id: string
  descricao: string
  ordem: number
}

export interface InstrumentoNaipeItem {
  [key: string]: unknown
  id: string
  instrumento: string
  naipe: string
  ordem: number
  g_instrumento_id?: number
  g_naipe_id?: number
}

export interface PessoaItem {
  [key: string]: unknown
  id: string
  nome: string
  email: string
  tipo: string
  naipe: string
  ativo: boolean
  telefone: string
  cpf?: string
  g_igreja_id?: number
  g_tipo_pessoa_id?: number
  g_naipe_id?: number
  g_instrumento_id?: number
  g_pessoa_naipe_id?: number
  posicao?: string
  principal?: boolean
}

export interface EventoItem {
  [key: string]: unknown
  id: string
  title: string
  date: string
  location: string
  obras: number
  status: "upcoming" | "today" | "past"
  descricao?: string
  data_evento?: string
  g_igreja_id?: number
  c_coral_id?: number
  o_orquestra_id?: number
}

export interface EventoMusicaItem {
  [key: string]: unknown
  id: string
  ordem?: number
  m_evento_id?: number
  m_musica_id?: number
  musica: string
  tonalidade: string
  bpm?: number
  duracao: string
}

export interface ObraItem {
  [key: string]: unknown
  id: string
  titulo: string
  compositor: string
  materiais: number
  eventos: number
  descricao?: string
  tonalidade?: string
  bpm?: number
  duracaoSegundos?: number
}

export interface MaterialItem {
  [key: string]: unknown
  id: string
  descricao: string
  tipo: string
  obra: string
  instrumento: string
  naipe: string
  instrumentoNaipe: string
  downloads: number
  arquivo_url?: string
  m_musica_id?: number
  g_naipe_id?: number
  g_instrumento_id?: number
  g_instrumento_naipe_id?: number
}

export interface UsuarioItem {
  [key: string]: unknown
  id: string
  nome: string
  email: string
  perfil: string
  ativo: boolean
  ultimoAcesso: string
  g_pessoa_id?: number
  g_perfil_id?: number
}

export interface PerfilItem {
  [key: string]: unknown
  id: string
  descricao: string
  quantidadeUsuarios: number
  quantidadePermissoes: number
}

export interface PermissaoItem {
  [key: string]: unknown
  id: string
  controlador: string
  acao: string
  nomeControlador: string
  nomeAcao: string
  admin: boolean
}

export interface PerfilPermissaoItem {
  [key: string]: unknown
  id: string
  g_perfil_id?: number
  g_permissao_id?: number
  perfil: string
  permissao: string
  controlador: string
  acao: string
  admin: boolean
}

export interface CoralItem {
  [key: string]: unknown
  id: string
  nome: string
  cidade: string
  regente: string
  membros: number
  status: string
  descricao?: string
  g_igreja_id?: number
  ativo?: boolean
}

export interface OrquestraItem {
  [key: string]: unknown
  id: string
  nome: string
  maestro: string
  igreja: string
  instrumentos: number
  agenda: string
  descricao?: string
  g_igreja_id?: number
  ativo?: boolean
}

export interface IgrejaItem {
  [key: string]: unknown
  id: string
  nome: string
  cidade: string
  corais: number
  orquestras: number
  responsavel: string
  descricao?: string
  endereco?: string
  g_cidade_id?: number
  ativo?: boolean
}

export interface MusicaItem {
  [key: string]: unknown
  id: string
  titulo: string
  compositor: string
  duracao: string
  arranjo: string
  status: string
  execucoes: number
  descricao?: string
  tonalidade?: string
  bpm?: number
  duracaoSegundos?: number
}

function normalizeTimeDuration(value: string) {
  const trimmed = value.trim()

  if (!trimmed) {
    return ""
  }

  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)

  if (!match) {
    return trimmed
  }

  const [, hours, minutes] = match

  return `${hours.padStart(2, "0")}:${minutes}`
}

function timeDurationToSeconds(value: string) {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)

  if (!match) {
    return 0
  }

  const [, hours, minutes, seconds] = match

  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds ?? "0")
}

function formatSecondsAsTime(totalSeconds: number) {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return ""
  }

  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (seconds > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
  }

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

const naipePalette: Record<string, Pick<NaipeItem, "cor" | "borderColor" | "textColor">> = {
  soprano: {
    cor: "bg-pink-500",
    borderColor: "border-pink-500/30",
    textColor: "text-pink-400",
  },
  contralto: {
    cor: "bg-amber-500",
    borderColor: "border-amber-500/30",
    textColor: "text-amber-400",
  },
  tenor: {
    cor: "bg-blue-500",
    borderColor: "border-blue-500/30",
    textColor: "text-blue-400",
  },
  baixo: {
    cor: "bg-emerald-500",
    borderColor: "border-emerald-500/30",
    textColor: "text-emerald-400",
  },
}

function resolveNaipePalette(value: string) {
  return naipePalette[value.toLowerCase()] ?? {
    cor: "bg-primary",
    borderColor: "border-primary/30",
    textColor: "text-primary",
  }
}

function resolveEventStatus(date: Date | null): EventoItem["status"] {
  if (!date) {
    return "upcoming"
  }

  const today = new Date()
  const now = today.getTime()
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  const endOfToday = startOfToday + 24 * 60 * 60 * 1000

  if (date.getTime() >= startOfToday && date.getTime() < endOfToday) {
    return "today"
  }

  return date.getTime() < now ? "past" : "upcoming"
}

export function matchesSearch(item: object, search: string) {
  if (!search.trim()) {
    return true
  }

  const normalizedSearch = search.trim().toLowerCase()

  return Object.values(item).some((value) =>
    String(value ?? "")
      .toLowerCase()
      .includes(normalizedSearch)
  )
}

export function mapNaipeItem(item: ApiRecord, index: number): NaipeItem {
  const nome = getString(item, ["descricao", "nome", "name", "titulo"], `Naipe ${index + 1}`)
  const palette = resolveNaipePalette(nome)

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    nome,
    descricao: getString(
      item,
      ["descricao", "description", "detalhes", "observacao"],
      "Descrição não informada"
    ),
    membros: getNumber(item, ["membros", "quantidade", "totalMembros", "integrantes", "members", "ordem"]),
    ...palette,
    instrumentos: getNumber(item, ["instrumentos", "quantidadeInstrumentos"], 0),
  }
}

export function mapInstrumentoItem(item: ApiRecord, index: number): InstrumentoItem {
  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    descricao: getString(item, ["descricao", "nome", "name"], `Instrumento ${index + 1}`),
    ordem: getNumber(item, ["ordem"], 0),
  }
}

export function mapInstrumentoNaipeItem(item: ApiRecord, index: number): InstrumentoNaipeItem {
  const instrumentoRecord = getRecord(item, ["g_instrumento", "instrumento"])
  const naipeRecord = getRecord(item, ["g_naipe", "naipe"])

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    instrumento: instrumentoRecord
      ? getString(instrumentoRecord, ["descricao", "nome"], "Instrumento não informado")
      : getString(item, ["instrumento", "descricao"], "Instrumento não informado"),
    naipe: naipeRecord
      ? getString(naipeRecord, ["descricao", "nome"], "Naipe não informado")
      : getString(item, ["naipe", "nome"], "Naipe não informado"),
    ordem: getNumber(item, ["ordem"], 0),
    g_instrumento_id: getNumber(item, ["g_instrumento_id"], getNumber(instrumentoRecord ?? {}, ["id"], 0)),
    g_naipe_id: getNumber(item, ["g_naipe_id"], getNumber(naipeRecord ?? {}, ["id"], 0)),
  }
}

export function mapPessoaItem(item: ApiRecord, index: number): PessoaItem {
  const pessoaRecord = getRecord(item, ["g_pessoa", "pessoa", "person"])
  const naipeRecord = getRecord(item, ["naipe", "g_naipe", "voice", "secao"])
  const instrumentoRecord = getRecord(item, ["g_instrumento", "instrumento", "instrument"])
  const igrejaRecord = pessoaRecord
    ? getRecord(pessoaRecord, ["g_igreja", "igreja"])
    : getRecord(item, ["g_igreja", "igreja"])
  const tipoRecord = pessoaRecord
    ? getRecord(pessoaRecord, ["g_tipo_pessoa", "tipoPessoa", "tipo_pessoa"])
    : getRecord(item, ["g_tipo_pessoa", "tipoPessoa", "tipo_pessoa"])
  const nome = pessoaRecord
    ? getString(pessoaRecord, ["descricao", "nome", "name"], `Pessoa ${index + 1}`)
    : getString(item, ["descricao", "nome", "name"], `Pessoa ${index + 1}`)

  return {
    id: pessoaRecord
      ? getString(pessoaRecord, ["id", "uuid", "codigo"], String(index + 1))
      : getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    nome,
    email: pessoaRecord
      ? getString(pessoaRecord, ["email", "mail"], "E-mail não informado")
      : getString(item, ["email", "mail"], "E-mail não informado"),
    tipo: tipoRecord
      ? getString(tipoRecord, ["descricao", "nome", "name"], "Membro")
      : getString(item, ["tipo", "role", "perfil", "funcao"], "Membro"),
    naipe: naipeRecord
      ? getString(naipeRecord, ["nome", "descricao", "name"], "Sem naipe")
      : getString(item, ["naipeNome", "naipe", "voiceType"], "Sem naipe"),
    ativo: pessoaRecord
      ? getBoolean(pessoaRecord, ["ativo", "active", "status"], true)
      : getBoolean(item, ["ativo", "active", "status"], true),
    telefone: pessoaRecord
      ? getString(pessoaRecord, ["telefone", "phone", "celular"], "Não informado")
      : getString(item, ["telefone", "phone", "celular"], "Não informado"),
    cpf: pessoaRecord
      ? getString(pessoaRecord, ["cpf"], "")
      : getString(item, ["cpf"], ""),
    g_igreja_id: pessoaRecord
      ? getNumber(pessoaRecord, ["g_igreja_id"], getNumber(igrejaRecord ?? {}, ["id"], 0))
      : getNumber(item, ["g_igreja_id"], getNumber(igrejaRecord ?? {}, ["id"], 0)),
    g_tipo_pessoa_id: pessoaRecord
      ? getNumber(pessoaRecord, ["g_tipo_pessoa_id"], 0)
      : getNumber(item, ["g_tipo_pessoa_id"], 0),
    g_naipe_id: naipeRecord
      ? getNumber(naipeRecord, ["id"], 0)
      : getNumber(item, ["g_naipe_id"], 0),
    g_instrumento_id: instrumentoRecord
      ? getNumber(instrumentoRecord, ["id"], 0)
      : getNumber(item, ["g_instrumento_id"], 0),
    g_pessoa_naipe_id: getNumber(item, ["id"], 0),
    posicao: getString(item, ["posicao"], ""),
    principal: getBoolean(item, ["principal"], false),
  }
}

export function mapEventoItem(item: ApiRecord, index: number): EventoItem {
  const date = getDate(item, ["dataHora", "data", "date", "inicio", "startAt", "data_evento"])
  const igrejaRecord = getRecord(item, ["g_igreja", "igreja", "church"])
  const coralRecord = getRecord(item, ["c_coral", "coral"])
  const orquestraRecord = getRecord(item, ["o_orquestra", "orquestra"])

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    title: getString(item, ["descricao", "titulo", "nome", "title"], `Evento ${index + 1}`),
    date: formatDateTime(date),
    location: igrejaRecord
      ? getString(igrejaRecord, ["descricao", "nome", "endereco"], "Local não informado")
      : getString(item, ["local", "location", "endereco"], "Local não informado"),
    obras: getNumber(item, ["obras", "quantidadeObras", "repertorio", "songs"]),
    status: resolveEventStatus(date),
    descricao: getString(item, ["descricao"], ""),
    data_evento: getString(item, ["data_evento"], ""),
    g_igreja_id: getNumber(item, ["g_igreja_id"], getNumber(igrejaRecord ?? {}, ["id"], 0)),
    c_coral_id: getNumber(item, ["c_coral_id"], getNumber(coralRecord ?? {}, ["id"], 0)),
    o_orquestra_id: getNumber(item, ["o_orquestra_id"], getNumber(orquestraRecord ?? {}, ["id"], 0)),
  }
}

export function mapEventoMusicaItem(item: ApiRecord, index: number): EventoMusicaItem {
  const musicaRecord = getRecord(item, ["m_musica", "musica", "music"])

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    ordem: getNumber(item, ["ordem"], 0) || undefined,
    m_evento_id: getNumber(item, ["m_evento_id"], 0) || undefined,
    m_musica_id: musicaRecord
      ? getNumber(musicaRecord, ["id"], getNumber(item, ["m_musica_id"], 0)) || undefined
      : getNumber(item, ["m_musica_id"], 0) || undefined,
    musica: musicaRecord
      ? getString(musicaRecord, ["descricao", "nome", "titulo"], "Música não informada")
      : getString(item, ["musica", "descricao"], "Música não informada"),
    tonalidade: musicaRecord
      ? getString(musicaRecord, ["tonalidade"], "")
      : getString(item, ["tonalidade"], ""),
    bpm: musicaRecord
      ? getNumber(musicaRecord, ["bpm"], 0) || undefined
      : getNumber(item, ["bpm"], 0) || undefined,
    duracao: musicaRecord
      ? normalizeTimeDuration(getString(musicaRecord, ["duracao"], "")) || "Sem duração"
      : normalizeTimeDuration(getString(item, ["duracao"], "")) || "Sem duração",
  }
}

export function mapObraItem(item: ApiRecord, index: number): ObraItem {
  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    titulo: getString(item, ["descricao", "titulo", "nome", "title"], `Obra ${index + 1}`),
    compositor: getString(item, ["compositor", "autor", "composer"], "Não informado"),
    materiais: getNumber(item, ["materiais", "quantidadeMateriais", "arquivos"]),
    eventos: getNumber(item, ["eventos", "quantidadeEventos", "apresentacoes"]),
    descricao: getString(item, ["descricao"], ""),
    tonalidade: getString(item, ["tonalidade"], ""),
    bpm: getNumber(item, ["bpm"], 0),
    duracaoSegundos: getNumber(item, ["duracao"], 0),
  }
}

export function mapMaterialItem(item: ApiRecord, index: number): MaterialItem {
  const obraRecord = getRecord(item, ["obra", "m_musica", "music", "repertorio"])
  const naipeRecord = getRecord(item, ["naipe", "g_naipe", "voice", "secao"])
  const instrumentoRecord = getRecord(item, ["g_instrumento", "instrumento", "instrument"])
  const instrumentoNaipeRecord = getRecord(item, ["g_instrumento_naipe", "instrumento_naipe"])
  const nestedInstrumentoRecord = instrumentoNaipeRecord
    ? getRecord(instrumentoNaipeRecord, ["g_instrumento", "instrumento"])
    : null
  const nestedNaipeRecord = instrumentoNaipeRecord
    ? getRecord(instrumentoNaipeRecord, ["g_naipe", "naipe"])
    : null
  const nestedInstrumentoDescricao = instrumentoNaipeRecord
    ? getString(instrumentoNaipeRecord, ["g_instrumento_descricao"], "")
    : ""
  const nestedNaipeDescricao = instrumentoNaipeRecord
    ? getString(instrumentoNaipeRecord, ["g_naipe_descricao"], "")
    : ""
  const instrumento = nestedInstrumentoRecord
    ? getString(nestedInstrumentoRecord, ["descricao", "nome"], "Instrumento não informado")
    : getString(item, ["g_instrumento_descricao"], "") ||
      nestedInstrumentoDescricao ||
      (instrumentoRecord
        ? getString(instrumentoRecord, ["descricao", "nome"], "Instrumento não informado")
        : getString(item, ["instrumentoNome", "instrumento"], "Instrumento não informado"))
  const naipe = nestedNaipeRecord
    ? getString(nestedNaipeRecord, ["nome", "descricao"], "Geral")
    : getString(item, ["g_naipe_descricao"], "") ||
      nestedNaipeDescricao ||
      (naipeRecord
        ? getString(naipeRecord, ["nome", "descricao"], "Geral")
        : getString(item, ["naipeNome", "naipe"], "Geral"))

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    descricao: getString(item, ["descricao", "nome", "title"], `Material ${index + 1}`),
    tipo: getString(item, ["tipo", "categoria", "type"], "Arquivo"),
    obra: obraRecord
      ? getString(obraRecord, ["titulo", "nome"], "Obra não informada")
      : getString(item, ["obraNome", "obra", "repertorio"], "Obra não informada"),
    instrumento,
    naipe,
    instrumentoNaipe: `${instrumento} - ${naipe}`,
    downloads: getNumber(item, ["downloads", "acessos", "downloadCount"]),
    arquivo_url: getString(item, ["arquivo_url"], ""),
    m_musica_id: obraRecord
      ? getNumber(obraRecord, ["id"], 0)
      : getNumber(item, ["m_musica_id"], 0),
    g_naipe_id: (() => {
      const id = nestedNaipeRecord
        ? getNumber(nestedNaipeRecord, ["id"], 0)
        : naipeRecord
          ? getNumber(naipeRecord, ["id"], 0)
          : getNumber(item, ["g_naipe_id"], 0)
      return id > 0 ? id : undefined
    })(),
    g_instrumento_id: (() => {
      const id = nestedInstrumentoRecord
        ? getNumber(nestedInstrumentoRecord, ["id"], 0)
        : getNumber(item, ["g_instrumento_id"], getNumber(instrumentoRecord ?? {}, ["id"], 0))
      return id > 0 ? id : undefined
    })(),
    g_instrumento_naipe_id: (() => {
      const id = getNumber(
        item,
        ["g_instrumento_naipe_id"],
        getNumber(instrumentoNaipeRecord ?? {}, ["id"], 0)
      )
      return id > 0 ? id : undefined
    })(),
  }
}

export function mapUsuarioItem(item: ApiRecord, index: number): UsuarioItem {
  const perfilRecord = getRecord(item, ["g_perfil", "perfil"])
  const pessoaRecord = getRecord(item, ["g_pessoa", "pessoa"])
  const ultimoAcesso = getDate(item, ["data_ultimo_acesso", "ultimoAcesso", "lastAccess", "updatedAt"])
  const nome = pessoaRecord
    ? getString(pessoaRecord, ["descricao", "nome"], `Usuário ${index + 1}`)
    : getString(item, ["descricao", "nome", "name"], `Usuário ${index + 1}`)

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    nome,
    email: getString(item, ["email", "mail"], "E-mail não informado"),
    perfil: perfilRecord
      ? getString(perfilRecord, ["descricao", "nome"], "Usuário")
      : getString(item, ["perfil", "role", "tipo", "g_perfil_id"], "Usuário"),
    ativo: !getBoolean(item, ["bloqueado"], false) && getBoolean(item, ["ativo", "active", "status"], true),
    ultimoAcesso: formatDateTime(ultimoAcesso),
    g_pessoa_id: getNumber(item, ["g_pessoa_id"], getNumber(pessoaRecord ?? {}, ["id"], 0)),
    g_perfil_id: perfilRecord
      ? getNumber(perfilRecord, ["id"], 0)
      : getNumber(item, ["g_perfil_id"], 0),
  }
}

export function mapPerfilItem(item: ApiRecord, index: number): PerfilItem {
  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    descricao: getString(item, ["descricao", "nome", "title"], `Perfil ${index + 1}`),
    quantidadeUsuarios: getNumber(item, ["quantidade_usuarios", "usuarios", "users"], 0),
    quantidadePermissoes: getNumber(item, ["quantidade_permissoes", "permissoes", "permissions"], 0),
  }
}

export function mapPermissaoItem(item: ApiRecord, index: number): PermissaoItem {
  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    controlador: getString(item, ["controlador", "controller"], ""),
    acao: getString(item, ["acao", "action"], ""),
    nomeControlador: getString(item, ["nome_controlador"], ""),
    nomeAcao: getString(item, ["nome_acao"], ""),
    admin: getBoolean(item, ["admin"], false),
  }
}

export function mapPerfilPermissaoItem(item: ApiRecord, index: number): PerfilPermissaoItem {
  const perfilRecord = getRecord(item, ["g_perfil", "perfil"])
  const permissaoRecord = getRecord(item, ["g_permissao", "permissao"])

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    g_perfil_id: perfilRecord
      ? getNumber(perfilRecord, ["id"], 0) || undefined
      : getNumber(item, ["g_perfil_id"], 0) || undefined,
    g_permissao_id: permissaoRecord
      ? getNumber(permissaoRecord, ["id"], 0) || undefined
      : getNumber(item, ["g_permissao_id"], 0) || undefined,
    perfil: perfilRecord
      ? getString(perfilRecord, ["descricao", "nome"], "Perfil")
      : getString(item, ["perfil"], "Perfil"),
    permissao: permissaoRecord
      ? `${getString(permissaoRecord, ["nome_controlador"], getString(permissaoRecord, ["controlador"], ""))} / ${getString(permissaoRecord, ["nome_acao"], getString(permissaoRecord, ["acao"], ""))}`
      : getString(item, ["permissao"], "Permissão"),
    controlador: permissaoRecord
      ? getString(permissaoRecord, ["controlador"], "")
      : getString(item, ["controlador"], ""),
    acao: permissaoRecord
      ? getString(permissaoRecord, ["acao"], "")
      : getString(item, ["acao"], ""),
    admin: permissaoRecord
      ? getBoolean(permissaoRecord, ["admin"], false)
      : getBoolean(item, ["admin"], false),
  }
}

export function mapCoralItem(item: ApiRecord, index: number): CoralItem {
  const igrejaRecord = getRecord(item, ["g_igreja", "igreja"])
  const cidadeRecord = igrejaRecord ? getRecord(igrejaRecord, ["g_cidade", "cidade"]) : null
  const nome = getString(item, ["descricao", "nome", "name"], `Coral ${index + 1}`)

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    nome,
    cidade: cidadeRecord
      ? getString(cidadeRecord, ["descricao", "cidade", "nome"], "Cidade não informada")
      : getString(item, ["cidade", "location"], "Cidade não informada"),
    regente: getString(item, ["regente", "maestro", "responsavel"], "Não informado"),
    membros: getNumber(item, ["membros", "integrantes", "quantidadeMembros"]),
    status: getBoolean(item, ["ativo"], true) ? "Ativo" : "Inativo",
    descricao: getString(item, ["descricao"], nome),
    g_igreja_id: getNumber(item, ["g_igreja_id"], getNumber(igrejaRecord ?? {}, ["id"], 0)),
    ativo: getBoolean(item, ["ativo"], true),
  }
}

export function mapOrquestraItem(item: ApiRecord, index: number): OrquestraItem {
  const igrejaRecord = getRecord(item, ["g_igreja", "igreja", "church"])
  const nome = getString(item, ["descricao", "nome", "name"], `Orquestra ${index + 1}`)

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    nome,
    maestro: getString(item, ["maestro", "regente", "responsavel"], "Não informado"),
    igreja: igrejaRecord
      ? getString(igrejaRecord, ["descricao", "nome"], "Igreja não informada")
      : getString(item, ["igrejaNome", "igreja"], "Igreja não informada"),
    instrumentos: getNumber(item, ["instrumentos", "integrantes", "quantidadeInstrumentos"]),
    agenda: getBoolean(item, ["ativo"], true) ? "Ativa" : "Inativa",
    descricao: getString(item, ["descricao"], nome),
    g_igreja_id: getNumber(item, ["g_igreja_id"], getNumber(igrejaRecord ?? {}, ["id"], 0)),
    ativo: getBoolean(item, ["ativo"], true),
  }
}

export function mapIgrejaItem(item: ApiRecord, index: number): IgrejaItem {
  const cidadeRecord = getRecord(item, ["g_cidade", "cidade"])
  const nome = getString(item, ["descricao", "nome", "name"], `Igreja ${index + 1}`)

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    nome,
    cidade: cidadeRecord
      ? getString(cidadeRecord, ["descricao", "nome"], "Cidade não informada")
      : getString(item, ["cidade", "location"], "Cidade não informada"),
    corais: getNumber(item, ["corais", "quantidadeCorais"]),
    orquestras: getNumber(item, ["orquestras", "quantidadeOrquestras"]),
    responsavel: getString(item, ["responsavel", "lider", "pastor", "endereco"], "Não informado"),
    descricao: getString(item, ["descricao"], nome),
    endereco: getString(item, ["endereco"], "Não informado"),
    g_cidade_id: getNumber(item, ["g_cidade_id"], getNumber(cidadeRecord ?? {}, ["id"], 0)),
    ativo: getBoolean(item, ["ativo"], true),
  }
}

export function mapMusicaItem(item: ApiRecord, index: number): MusicaItem {
  const rawDuration = getString(item, ["duracao", "duration"], "")
  const duracaoEmSegundos = getNumber(item, ["duracao"], 0)
  const duracaoNormalizada = rawDuration.includes(":")
    ? normalizeTimeDuration(rawDuration)
    : formatSecondsAsTime(duracaoEmSegundos)

  return {
    id: getString(item, ["id", "uuid", "codigo"], String(index + 1)),
    titulo: getString(item, ["descricao", "titulo", "nome", "title"], `Música ${index + 1}`),
    compositor: getString(item, ["compositor", "autor", "composer"], "Não informado"),
    duracao: duracaoNormalizada || "Não informada",
    arranjo: getString(item, ["arranjo", "arrangement", "tonalidade"], "Não informado"),
    status: getNumber(item, ["bpm"]) > 0 ? "Em repertório" : "Sem status",
    execucoes: getNumber(item, ["execucoes", "apresentacoes", "plays", "bpm"]),
    descricao: getString(item, ["descricao"], ""),
    tonalidade: getString(item, ["tonalidade"], ""),
    bpm: getNumber(item, ["bpm"], 0),
    duracaoSegundos: duracaoNormalizada ? timeDurationToSeconds(duracaoNormalizada) : duracaoEmSegundos,
  }
}

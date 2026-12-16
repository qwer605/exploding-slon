import type { RoomClientError } from './room-client';

export const languages = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'uk', label: 'UA', name: 'Українська' },
  { code: 'ru', label: 'RU', name: 'Русский' },
] as const;

export type Language = (typeof languages)[number]['code'];

const english = {
  language: 'Language',
  capacity: (min: number, max: number) => `${min}–${max} players`,
  game: 'Game',
  room: 'Game room',
  reconnecting: 'Reconnecting…',
  disconnected: 'Connection lost.',
  yourTurn: 'Your turn',
  turn: (turn: number, player: number) => `Turn ${turn} · Player ${player}`,
  seats: (occupied: number, total: number) => `${occupied} of ${total} seats taken`,
  players: 'Players',
  player: (seat: number) => `Player ${seat}`,
  you: 'You',
  host: 'Host',
  online: 'Online',
  offline: 'Offline',
  notPlaying: 'Not playing',
  vacant: 'Open seat',
  reconnect: 'Reconnect',
  pass: 'Pass turn',
  start: 'Start game',
  minPlayers: 'At least two players are needed to start.',
  waitingForPlayers: 'Waiting for all players to connect.',
  waitingForHost: 'The host will start the game when everyone is ready.',
  invite: 'Invite friends',
  inviteLink: 'Invite link',
  copied: 'Copied',
  copyLink: 'Copy link',
  invited: 'You’re invited',
  joinHint: 'Join the game room as a guest.',
  gatherFriends: 'Get your friends together',
  createHint: 'Create a room and share the link to play together.',
  connecting: 'Connecting…',
  join: 'Join room',
  creating: 'Creating room…',
  create: 'Create room',
  unavailable: 'The game server is currently unavailable.',
  errors: {
    missing: 'Room not found. Check the link or create a new room.',
    full: 'The room already has five players.',
    started: 'The game has already started.',
    invalid: 'Couldn’t complete the action.',
    stale: 'The room was updated. Please try again.',
    notHost: 'Only the host can start the game.',
    notReady: 'At least two players are needed to start. Everyone must be online.',
    notYourTurn: 'It’s another player’s turn.',
    serverUnreachable: 'Couldn’t connect to the server. Please try again.',
    roomDisconnected: 'Lost connection to the room. Please reconnect.',
  } satisfies Record<RoomClientError, string>,
};

export const translations = {
  en: english,
  uk: {
    language: 'Мова',
    capacity: (min, max) => `${min}–${max} гравців`,
    game: 'Партія',
    room: 'Ігрова кімната',
    reconnecting: 'Відновлюємо з’єднання…',
    disconnected: 'З’єднання втрачено.',
    yourTurn: 'Ваш хід',
    turn: (turn, player) => `Хід ${turn} · Гравець ${player}`,
    seats: (occupied, total) => `Зайнято ${occupied} з ${total} місць`,
    players: 'Гравці',
    player: (seat) => `Гравець ${seat}`,
    you: 'Ви',
    host: 'Ведучий',
    online: 'У мережі',
    offline: 'Поза мережею',
    notPlaying: 'Не бере участі',
    vacant: 'Вільне місце',
    reconnect: 'Під’єднатися знову',
    pass: 'Передати хід',
    start: 'Почати партію',
    minPlayers: 'Для початку потрібно щонайменше двоє гравців.',
    waitingForPlayers: 'Чекаємо, поки під’єднаються всі гравці.',
    waitingForHost: 'Ведучий почне партію, коли всі будуть готові.',
    invite: 'Запросити друзів',
    inviteLink: 'Посилання-запрошення',
    copied: 'Скопійовано',
    copyLink: 'Копіювати посилання',
    invited: 'Вас запросили',
    joinHint: 'Приєднайтеся до ігрової кімнати як гість.',
    gatherFriends: 'Зберіть друзів',
    createHint: 'Створіть кімнату й поділіться посиланням, щоб зіграти разом.',
    connecting: 'Під’єднуємося…',
    join: 'Увійти до кімнати',
    creating: 'Створюємо кімнату…',
    create: 'Створити кімнату',
    unavailable: 'Ігровий сервер наразі недоступний.',
    errors: {
      missing: 'Кімнату не знайдено. Перевірте посилання або створіть нову кімнату.',
      full: 'У кімнаті вже п’ять гравців.',
      started: 'Партія вже почалася.',
      invalid: 'Не вдалося виконати дію.',
      stale: 'Стан кімнати змінився. Спробуйте ще раз.',
      notHost: 'Почати партію може лише ведучий.',
      notReady: 'Для початку потрібно щонайменше двоє гравців. Усі мають бути в мережі.',
      notYourTurn: 'Зараз хід іншого гравця.',
      serverUnreachable: 'Не вдалося під’єднатися до сервера. Спробуйте ще раз.',
      roomDisconnected: 'Зв’язок із кімнатою втрачено. Під’єднайтеся знову.',
    },
  },
  ru: {
    language: 'Язык',
    capacity: (min, max) => `${min}–${max} игроков`,
    game: 'Партия',
    room: 'Игровая комната',
    reconnecting: 'Восстанавливаем соединение…',
    disconnected: 'Соединение потеряно.',
    yourTurn: 'Ваш ход',
    turn: (turn, player) => `Ход ${turn} · Игрок ${player}`,
    seats: (occupied, total) => `${occupied} из ${total} мест занято`,
    players: 'Игроки',
    player: (seat) => `Игрок ${seat}`,
    you: 'Вы',
    host: 'Ведущий',
    online: 'В сети',
    offline: 'Не в сети',
    notPlaying: 'Не участвует',
    vacant: 'Свободно',
    reconnect: 'Подключиться снова',
    pass: 'Передать ход',
    start: 'Начать партию',
    minPlayers: 'Для начала нужно хотя бы два игрока.',
    waitingForPlayers: 'Ожидаем подключения всех участников.',
    waitingForHost: 'Ведущий начнёт партию, когда все соберутся.',
    invite: 'Пригласить друзей',
    inviteLink: 'Ссылка-приглашение',
    copied: 'Скопировано',
    copyLink: 'Копировать ссылку',
    invited: 'Вас пригласили',
    joinHint: 'Присоединяйтесь к игровой комнате как гость.',
    gatherFriends: 'Соберите друзей',
    createHint: 'Создайте комнату и отправьте ссылку, чтобы сыграть вместе.',
    connecting: 'Подключаемся…',
    join: 'Войти в комнату',
    creating: 'Создаём комнату…',
    create: 'Создать комнату',
    unavailable: 'Игровой сервер пока недоступен.',
    errors: {
      missing: 'Комната не найдена. Проверьте ссылку или создайте новую комнату.',
      full: 'В комнате уже пять игроков.',
      started: 'Партия уже началась.',
      invalid: 'Не удалось выполнить действие.',
      stale: 'Состояние комнаты обновилось. Повторите действие.',
      notHost: 'Начать партию может ведущий.',
      notReady: 'Для начала нужно хотя бы два игрока. Все участники должны быть онлайн.',
      notYourTurn: 'Сейчас ход другого игрока.',
      serverUnreachable: 'Не удалось подключиться к серверу. Попробуйте ещё раз.',
      roomDisconnected: 'Связь с комнатой потеряна. Подключитесь снова.',
    },
  },
} satisfies Record<Language, typeof english>;

const languageKey = 'exploding-slon.language';

export function readLanguage(): Language {
  try {
    const stored = localStorage.getItem(languageKey);
    return languages.find((language) => language.code === stored)?.code ?? 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(languageKey, language);
  } catch {
    // The current selection still applies when browser storage is unavailable.
  }
}

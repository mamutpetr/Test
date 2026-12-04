"""Рекрутинговий бот-воронка.

Кандидат відкриває бота за посиланням → бачить інформацію → заповнює анкету →
анкета приходить рекрутеру. Рекрутер може відповісти кандидату прямо з бота
(Reply на анкету). Також бот публікує шаблони в групах/каналах, куди його
свідомо додали адміни (команда /post у групі або /broadcast від рекрутера).
"""
import asyncio
import json
import logging
import os
from pathlib import Path

from aiogram import Bot, Dispatcher, F, Router
from aiogram.filters import Command, CommandObject, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import (ChatMemberUpdated, KeyboardButton, Message,
                           ReplyKeyboardMarkup, ReplyKeyboardRemove,
                           InlineKeyboardButton, InlineKeyboardMarkup,
                           CallbackQuery)
from dotenv import load_dotenv

from texts import QUESTIONS, TEMPLATES, WELCOME, DONE

load_dotenv()
TOKEN = os.environ["BOT_TOKEN"]
RECRUITER_ID = int(os.environ["RECRUITER_ID"])
DATA = Path(os.environ.get("DATA_FILE", "data.json"))

logging.basicConfig(level=logging.INFO)
router = Router()


# ---------- просте сховище ----------
def load() -> dict:
    if DATA.exists():
        return json.loads(DATA.read_text(encoding="utf-8"))
    return {"chats": {}, "sources": {}, "replies": {}}


def save(d: dict) -> None:
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")


# ---------- анкета ----------
class Form(StatesGroup):
    answering = State()


def apply_kb() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="📝 Заповнити анкету", callback_data="apply")],
    ])


@router.message(CommandStart(), F.chat.type == "private")
async def start(msg: Message, command: CommandObject, state: FSMContext):
    await state.clear()
    src = command.args or "direct"
    await state.update_data(source=src)
    d = load()
    d["sources"][src] = d["sources"].get(src, 0) + 1
    save(d)
    await msg.answer(WELCOME, reply_markup=apply_kb())


@router.callback_query(F.data == "apply")
async def begin(cb: CallbackQuery, state: FSMContext):
    await cb.answer()
    await state.set_state(Form.answering)
    await state.update_data(i=0, answers=[])
    await ask(cb.message, 0)


async def ask(msg: Message, i: int):
    q = QUESTIONS[i]
    kb = ReplyKeyboardRemove()
    if q.get("phone"):
        kb = ReplyKeyboardMarkup(resize_keyboard=True, one_time_keyboard=True,
                                 keyboard=[[KeyboardButton(text="📱 Поділитися номером",
                                                           request_contact=True)]])
    await msg.answer(f"({i + 1}/{len(QUESTIONS)}) {q['text']}", reply_markup=kb)


@router.message(Form.answering)
async def answer(msg: Message, state: FSMContext, bot: Bot):
    data = await state.get_data()
    i = data["i"]
    value = msg.contact.phone_number if msg.contact else (msg.text or "").strip()
    if not value:
        await msg.answer("Надішліть, будь ласка, відповідь текстом.")
        return
    answers = data["answers"] + [value]
    if i + 1 < len(QUESTIONS):
        await state.update_data(i=i + 1, answers=answers)
        await ask(msg, i + 1)
        return

    await state.clear()
    await msg.answer(DONE, reply_markup=ReplyKeyboardRemove())

    u = msg.from_user
    lines = [f"🆕 <b>Нова анкета</b> (джерело: <code>{data.get('source', 'direct')}</code>)",
             f"Telegram: {u.full_name}" + (f" @{u.username}" if u.username else ""),
             f"ID: <code>{u.id}</code>", ""]
    lines += [f"<b>{q['text']}</b>\n{a}" for q, a in zip(QUESTIONS, answers)]
    lines += ["", "↩️ Відповідайте на це повідомлення (Reply) — відповідь піде кандидату."]
    sent = await bot.send_message(RECRUITER_ID, "\n".join(lines))
    d = load()
    d["replies"][str(sent.message_id)] = u.id
    save(d)


# ---------- кандидат пише вільний текст поза анкетою ----------
@router.message(F.chat.type == "private", F.from_user.id != RECRUITER_ID)
async def free_text(msg: Message, bot: Bot):
    fwd = await msg.forward(RECRUITER_ID)
    d = load()
    d["replies"][str(fwd.message_id)] = msg.from_user.id
    save(d)
    await msg.answer("Повідомлення передано рекрутеру. Щоб заповнити анкету — /start")


# ---------- рекрутер ----------
def is_recruiter(msg: Message) -> bool:
    return msg.from_user and msg.from_user.id == RECRUITER_ID


@router.message(Command("help"), F.chat.type == "private")
async def help_cmd(msg: Message):
    if not is_recruiter(msg):
        return
    await msg.answer(
        "<b>Команди рекрутера</b>\n"
        "/stats — скільки людей прийшло з кожного посилання\n"
        "/chats — групи/канали, куди додано бота\n"
        "/templates — переглянути шаблони\n"
        "/broadcast N — опублікувати шаблон N у всі ці групи/канали\n"
        "/link назва — трекінг-посилання для розміщення\n"
        "Reply на анкету — відповісти кандидату.")


@router.message(Command("stats"), F.chat.type == "private")
async def stats(msg: Message):
    if not is_recruiter(msg):
        return
    s = load()["sources"]
    txt = "\n".join(f"{k}: {v}" for k, v in sorted(s.items(), key=lambda x: -x[1])) or "Поки порожньо"
    await msg.answer("📊 Переходи по джерелах:\n" + txt)


@router.message(Command("chats"), F.chat.type == "private")
async def chats(msg: Message):
    if not is_recruiter(msg):
        return
    c = load()["chats"]
    await msg.answer("\n".join(f"• {t}" for t in c.values()) or "Бота ще нікуди не додали.")


@router.message(Command("templates"), F.chat.type == "private")
async def templates(msg: Message):
    if not is_recruiter(msg):
        return
    for n, t in enumerate(TEMPLATES, 1):
        await msg.answer(f"<b>Шаблон {n}</b>\n\n{t}")


@router.message(Command("link"), F.chat.type == "private")
async def link(msg: Message, command: CommandObject, bot: Bot):
    if not is_recruiter(msg):
        return
    me = await bot.get_me()
    tag = (command.args or "direct").replace(" ", "_")[:60]
    await msg.answer(f"https://t.me/{me.username}?start={tag}")


@router.message(Command("broadcast"), F.chat.type == "private")
async def broadcast(msg: Message, command: CommandObject, bot: Bot):
    if not is_recruiter(msg):
        return
    try:
        t = TEMPLATES[int(command.args) - 1]
    except (TypeError, ValueError, IndexError):
        await msg.answer(f"Вкажіть номер шаблону 1–{len(TEMPLATES)}: /broadcast 1")
        return
    me = await bot.get_me()
    d = load()
    ok = 0
    for cid in list(d["chats"]):
        url = f"https://t.me/{me.username}?start=chat{cid.lstrip('-')}"
        kb = InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="📝 Подати заявку", url=url)]])
        try:
            await bot.send_message(int(cid), t, reply_markup=kb)
            ok += 1
        except Exception as e:  # бота видалили / немає прав
            logging.warning("chat %s: %s", cid, e)
        await asyncio.sleep(1)
    await msg.answer(f"Опубліковано в {ok} з {len(d['chats'])} чатів.")


@router.message(F.chat.id == RECRUITER_ID, F.reply_to_message)
async def recruiter_reply(msg: Message, bot: Bot):
    uid = load()["replies"].get(str(msg.reply_to_message.message_id))
    if not uid:
        await msg.answer("Не знайшов, кому це. Відповідайте Reply саме на анкету.")
        return
    await msg.copy_to(uid)
    await msg.answer("✅ Надіслано кандидату.")


# ---------- облік груп/каналів, куди додали бота ----------
@router.my_chat_member()
async def added(ev: ChatMemberUpdated, bot: Bot):
    d = load()
    cid = str(ev.chat.id)
    if ev.new_chat_member.status in ("member", "administrator"):
        d["chats"][cid] = ev.chat.title or cid
        await bot.send_message(RECRUITER_ID, f"➕ Бота додали: {ev.chat.title}")
    else:
        d["chats"].pop(cid, None)
    save(d)


@router.message(Command("post"), F.chat.type.in_({"group", "supergroup"}))
async def post_in_group(msg: Message, command: CommandObject, bot: Bot):
    m = await bot.get_chat_member(msg.chat.id, msg.from_user.id)
    if m.status not in ("administrator", "creator"):
        return
    try:
        t = TEMPLATES[int(command.args or 1) - 1]
    except (ValueError, IndexError):
        t = TEMPLATES[0]
    me = await bot.get_me()
    url = f"https://t.me/{me.username}?start=chat{str(msg.chat.id).lstrip('-')}"
    await msg.answer(t, reply_markup=InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text="📝 Подати заявку", url=url)]]))


async def main():
    from aiogram.client.default import DefaultBotProperties
    bot = Bot(TOKEN, default=DefaultBotProperties(parse_mode="HTML"))
    dp = Dispatcher()
    dp.include_router(router)
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())

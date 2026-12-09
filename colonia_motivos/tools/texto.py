# Normalização de texto para alinhar roteiro e transcrição: minúsculas, sem acento, e números por extenso
# (o Whisper escreve "6 horas e 47", o roteiro diz "seis horas e quarenta e sete").
import re, unicodedata

UN = 'zero um dois tres quatro cinco seis sete oito nove dez onze doze treze catorze quinze dezesseis dezessete dezoito dezenove'.split()
DZ = {20: 'vinte', 30: 'trinta', 40: 'quarenta', 50: 'cinquenta', 60: 'sessenta', 70: 'setenta', 80: 'oitenta', 90: 'noventa'}


def extenso(n):
    if n < 20: return UN[n]
    if n < 100: return DZ[n // 10 * 10] + ('' if n % 10 == 0 else ' e ' + UN[n % 10])
    return str(n)


def norm(s):
    s = unicodedata.normalize('NFD', s.lower()); s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    s = re.sub(r'\d+', lambda m: ' ' + extenso(int(m.group())) + ' ', s)
    return re.findall(r'[a-z0-9]+', s)

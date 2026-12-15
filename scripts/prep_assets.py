# -*- coding: utf-8 -*-
"""Copy & optimize source assets (posters/videos/comics) into the web project."""
import os, shutil
from PIL import Image

WS = r'C:\Users\26761\Documents\deepseek-harness\default-workspace\bencao-yuanjing'
IMG_POSTERS = os.path.join(WS, 'assets', 'img', 'posters')
IMG_COMICS = os.path.join(WS, 'assets', 'img', 'comics')
VID = os.path.join(WS, 'assets', 'video')
DOC = os.path.join(WS, 'assets', 'docs')
for d in (IMG_POSTERS, IMG_COMICS, VID, DOC):
    os.makedirs(d, exist_ok=True)

posters_src = r'F:\Desktop\本草寻圣图志-五境静态海报'
poster_map = {
    '第一境--立志蕲艾.png': 'jing1.jpg',
    '第二境--求真蕲蛇.png': 'jing2.jpg',
    '第三境--博采蕲竹.png': 'jing3.jpg',
    '第四境--考辨蕲龟.png': 'jing4.jpg',
    '第五境--济世归一.png': 'jing5.jpg',
}
for src, dst in poster_map.items():
    im = Image.open(os.path.join(posters_src, src)).convert('RGB')
    im.thumbnail((1600, 2400))
    im.save(os.path.join(IMG_POSTERS, dst), quality=88, optimize=True)
    print('poster', dst, im.size)

videos_src = r'F:\Desktop\本草寻圣图志-五境动态海报'
video_map = {
    '01_第一境_立志蕲艾.mp4': 'jing1.mp4',
    '02_第二境_求真蕲蛇.mp4': 'jing2.mp4',
    '03_第三境_博采蕲竹.mp4': 'jing3.mp4',
    '04_第四境_考辨蕲龟.mp4': 'jing4.mp4',
    '05_第五境_济世归一.mp4': 'jing5.mp4',
}
for src, dst in video_map.items():
    shutil.copy2(os.path.join(videos_src, src), os.path.join(VID, dst))
    print('video', dst)

comics_src = r'F:\Desktop\王绍康 + 汉语言 2505 班 +《医圣的跨时空救援 系列漫画》+AI 健康科普漫画赛道+18771608443'
comic_map = {
    '1 蛇咬避坑指南.png': 'comic1.jpg',
    '2 抗疟神蒿.png': 'comic2.jpg',
    '3 蒙汗药的秘密.png': 'comic3.jpg',
    '4 苦口良药.png': 'comic4.jpg',
    '5 长生丹的真相.png': 'comic5.jpg',
}
for src, dst in comic_map.items():
    im = Image.open(os.path.join(comics_src, src)).convert('RGB')
    im.thumbnail((1400, 2000))
    im.save(os.path.join(IMG_COMICS, dst), quality=88, optimize=True)
    print('comic', dst, im.size)

pdf_name = '医圣的跨时空救援-系列漫画讲解图.pdf'
shutil.copy2(os.path.join(comics_src, pdf_name), os.path.join(DOC, pdf_name))
print('pdf copied')
print('OK')

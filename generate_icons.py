from PIL import Image
import os

source = r'C:\Users\Augusto\.gemini\antigravity\brain\a55fa22d-d149-43ad-8f8a-e5a47e0edae8\media__1775703155923.png'
base_dir = r'c:\Users\Augusto\Documents\APPS Augusto\checklist-obras - Serra Sul\frontend'
icons_dir = os.path.join(base_dir, 'public', 'icons')
public_dir = os.path.join(base_dir, 'public')

if not os.path.exists(icons_dir):
    os.makedirs(icons_dir)

img = Image.open(source)

# Standardize to square (center crop)
w, h = img.size
min_dim = min(w, h)
left = (w - min_dim)/2
top = (h - min_dim)/2
right = (w + min_dim)/2
bottom = (h + min_dim)/2

img_square = img.crop((left, top, right, bottom))

# Paths
icon_192 = os.path.join(icons_dir, 'icon-192x192.png')
icon_512 = os.path.join(icons_dir, 'icon-512x512.png')
apple_icon = os.path.join(public_dir, 'apple-touch-icon.png')
favicon = os.path.join(public_dir, 'favicon.ico')

# Resize and save
img_square.resize((192, 192), Image.Resampling.LANCZOS).save(icon_192, 'PNG')
img_square.resize((512, 512), Image.Resampling.LANCZOS).save(icon_512, 'PNG')
img_square.resize((180, 180), Image.Resampling.LANCZOS).save(apple_icon, 'PNG')
# For favicon.ico we use 32x32 mostly
img_square.resize((32, 32), Image.Resampling.LANCZOS).save(favicon, 'ICO')

print("Icons generated successfully.")

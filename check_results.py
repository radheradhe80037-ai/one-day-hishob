import requests
from bs4 import BeautifulSoup

html = requests.get("https://sattamatkaopen.com/").text
soup = BeautifulSoup(html, "html.parser")

for article in soup.select("article.mk"):
    if "old" in article.get("class", []):
        continue
    heading = article.select_one("h3")
    result = article.select_one(".res")
    if heading:
        print(heading.get_text(" ", strip=True), "=>",
              result.get_text(" ", strip=True) if result else "NO RESULT")

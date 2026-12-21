#!/usr/bin/env python3
"""Write the encyclopedia Markdown files from the curated migration tables.

This helper is for rebuilding the Markdown layer. The Markdown files are the
source of truth after they are written. Do not commit raw research dumps.
"""

from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


def yaml_list(values):
    if not values:
        return "[]"
    lines = [""]
    for value in values:
        lines.append(f"  - {value}")
    return "\n".join(lines)


def yaml_scalar(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    if value is None:
        return '""'
    text = str(value)
    if text == "":
        return '""'
    if any(ch in text for ch in [":", "#", "{", "}", "[", "]", ",", "&", "*", "!", "|", ">", "'", '"', "%", "@", "`"]):
        escaped = text.replace('"', '\\"')
        return f'"{escaped}"'
    if text.lower() in {"true", "false", "null"}:
        return f'"{text}"'
    return text


def write_md(path: Path, meta: dict, body: str):
    path.parent.mkdir(parents=True, exist_ok=True)
    lines = ["---"]
    for key, value in meta.items():
        if isinstance(value, list):
            rendered = yaml_list(value)
            if rendered == "[]":
                lines.append(f"{key}: []")
            else:
                lines.append(f"{key}:{rendered}")
        else:
            lines.append(f"{key}: {yaml_scalar(value)}")
    lines.append("---")
    lines.append("")
    lines.append(body.strip())
    lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")


def person(**kwargs):
    return kwargs


# People, sources, stories, and photos are filled in by migrate().
PEOPLE = []
SOURCES = []
STORIES = []
PHOTOS = []


def add_person(**kwargs):
    PEOPLE.append(kwargs)


def add_source(**kwargs):
    SOURCES.append(kwargs)


def add_story(**kwargs):
    STORIES.append(kwargs)


def add_photo(**kwargs):
    PHOTOS.append(kwargs)


def migrate():
    # --- sources ---
    add_source(
        id="src-1942-draft-paul-borgese",
        title="World War II draft registration card, Paul Borgese, 1942",
        type="civil-record",
        date_covered="1942",
        url="https://www.familysearch.org/ark:/61903/1:1:XRYT-TN5",
        people=["paul-borgese-1895"],
        confidence="confirmed",
        body="FamilySearch image XRYT-TN5. The card gives the name Paul Borgese, age 46, and a birth date of December 15, 1895, in Italy. The person who will always know his address is Josie Borgese. His employer is Thomas Borgese, 205 Wright Street, Newark, New Jersey.",
    )
    add_source(
        id="src-1938-paul-borgese-naturalization",
        title="Naturalization petition, Southern District of New York, 1938",
        type="civil-record",
        date_covered="1938",
        url="https://www.familysearch.org/ark:/61903/1:1:7QDK-TMN2",
        people=["paul-borgese-1895", "josephine-farinella-1904", "thomas-borgese-1929", "anthony-farinella"],
        confidence="confirmed",
        body="FamilySearch 7QDK-TMN2, film M1972, image 418. The petition says Paul Borgese was born in Misilmeri on December 15, 1895; that he married Josephine on April 24, 1927; that she was born in New York on January 18, 1904; that their son Thomas was born January 21, 1929; and that he arrived at New York on February 3, 1921, on the ship Sofia, as Paolo Borgese. Witness Anthony Farinella. Certificate 318254. A machine transcript of the same image misreads some words.",
    )
    add_source(
        id="src-1927-paul-josephine-marriage",
        title="New York City marriage certificate index, April 24, 1927, Manhattan, certificate 10984",
        type="civil-record",
        date_covered="1927-04-24",
        url="https://www.familysearch.org/ark:/61903/1:1:24W3-TQR",
        people=["paul-borgese-1895", "josephine-farinella-1904", "tommaso-borgese-misilmeri", "angela-portanova"],
        confidence="confirmed",
        body="Paolo Borgese, age 31, of Miselmeri, parents Tommaso Borgese and Angela Portanova. Bride Giuseppina Farinella, age 33, born about 1894 in New York City. The age on this index conflicts with the January 18, 1904 birth date on the 1938 petition. Both stay.",
    )
    add_source(
        id="src-1921-sofia-paolo-borgese",
        title="Passenger list, ship Sofia, arrived New York February 3, 1921",
        type="manifest",
        date_covered="1921-02-03",
        url="https://www.familysearch.org/ark:/61903/1:1:J6K1-TPG",
        people=["paul-borgese-1895", "tommaso-borgese-misilmeri", "carlo-mirto"],
        confidence="confirmed",
        body="FamilySearch J6K1-TPG; Ellis Island T715, film 2920, page 158. Paolo Borgese, age 25, single, from Misilmeri, sailed from Palermo. Father Tommaso. Cousin Carlo Mirto is listed.",
    )
    add_source(
        id="src-1940-census-borgese",
        title="1940 U.S. census, Manhattan, enumeration district 31-686, sheet 62A",
        type="census",
        date_covered="1940",
        url="https://www.familysearch.org/ark:/61903/1:1:K7MH-GR7",
        people=["paul-borgese-1895", "josephine-farinella-1904", "thomas-borgese-1929"],
        confidence="confirmed",
        body="Paul age 42, Josephine age 36, Thomas age 11, in the same house since 1935. Census ages imply later birth years than the dated records. The dated records stay.",
    )
    add_source(
        id="src-1950-census-borgese",
        title="1950 U.S. census, Queens, enumeration district 41-752, page 73",
        type="census",
        date_covered="1950",
        url="https://www.familysearch.org/ark:/61903/1:1:6XY9-PFH9",
        people=["paul-borgese-1895", "josephine-farinella-1904", "thomas-borgese-1929", "rosa-leone"],
        confidence="confirmed",
        body="Rose Farrinella, age 70, born in Italy; Paul Borgese, age 53, her son-in-law; Josephine, age 46; Thomas Jr., age 21.",
    )
    add_source(
        id="src-ssdi-paul-borgese",
        title="Social Security Death Index, Paul Borgese",
        type="civil-record",
        date_covered="1895-1979",
        url="https://www.familysearch.org/ark:/61903/1:1:JKGS-2M5",
        people=["paul-borgese-1895"],
        confidence="confirmed",
        body="Born December 15, 1895, died January 1979, last residence zip 07601, Hackensack, New Jersey. The day of death is not given. The index does not name a wife or son. A sortedbyname.com transcription of the Death Master File gives the same birth and death month: https://sortedbyname.com/letter_b/borgese/index_6.html",
    )
    add_source(
        id="src-numident-thomas-borgese",
        title="Social Security NUMIDENT for Thomas Anthony Borgese",
        type="civil-record",
        date_covered="1929-2005",
        url="https://www.familysearch.org/ark:/61903/1:1:6KMR-3TBG",
        people=["thomas-borgese-1929", "paul-borgese-1895", "josephine-farinella-1904"],
        confidence="confirmed",
        body="Birth in New York City in January 1929. Both the 11th and the 21st appear in the transcriptions. Death June 8, 2005. Parents Paul Borgese and Josephine Farinella. Army service 25 April 1951 to 2 February 1952 is on the sortedbyname transcription: https://sortedbyname.com/letter_b/borgese/index_7.html",
    )
    add_source(
        id="src-2005-thomas-borgese-obit",
        title="Falmouth Enterprise, June 10, 2005, page 2, obituary of Thomas A. Borgese",
        type="obituary",
        date_covered="2005-06-08",
        url="https://falmouth.historyarchives.online/viewer?i=f&d=01011896-12312026&k=borgese%20thomas&m=between&ord=k1&fn=the_falmouth_enterprise_usa_massachusetts_falmouth_20050610_english_2&df=1&dt=10&cid=3174",
        people=["thomas-borgese-1929", "paul-borgese-1895", "josephine-farinella-1904", "gloria-borgese", "joan-ripple", "paul-borgese", "andrew-borgese"],
        confidence="confirmed",
        body="Died June 8, 2005, of leukemia; of New York City and Woods Hole. Husband of Gloria Borgese. Only child of Paulo and Josephine Borgese. Children named: Joan Ripple, Paul Borgese, Andrew P. Borgese. Burial Churchyard Cemetery, Church of the Messiah, Woods Hole. A Chapman Funeral Home page title says June 6, 2005; that conflict stays. https://www.chapmanfuneral.com/obituaries/Thomas-A-Borgese?obId=20706789",
    )
    add_source(
        id="src-2010-elisa-saracco-obit",
        title="Falmouth Enterprise, August 31, 2010, page 2, obituary of Elisa (Mariotti) Saracco",
        type="obituary",
        date_covered="2010-08-28",
        url="https://falmouth.historyarchives.online/viewer?i=f&d=01011896-12312026&k=saracco%20elisa&m=between&ord=k1&fn=the_falmouth_enterprise_usa_massachusetts_falmouth_20100831_english_2&df=1&dt=6&cid=3174",
        people=["elisa-mariotti-1907", "giovanni-saracco-1903", "gloria-borgese", "joan-ripple", "paul-borgese", "andrew-borgese"],
        confidence="confirmed",
        body="Died August 28, 2010, at Heritage at Falmouth. Widow of John Saracco, who died 1969. Born Pesaro, Italy; apprenticed to a tailor; came to the United States at 15. Dressmaker in the New York garment district; retired at 78. Stranded five hours in a subway during the November 1965 blackout. Daughter Gloria Borgese is named. August 31 is the publication date.",
    )
    add_source(
        id="src-1903-giovanni-saracco-birth",
        title="Birth act of Giovanni Saracco, Castelnuovo Belbo, 1903, no. 38",
        type="civil-record",
        date_covered="1903-06-04",
        url="",
        people=["giovanni-saracco-1903", "angelo-saracco", "palmerina-soave", "francesco-saracco"],
        confidence="confirmed",
        body="Certified copies mailed to the family and photographed 9 December 2026. Registered 7 June 1903. Declarant Saracco Angelo, son of the late Francesco, blacksmith. Birth 4 June 1903. Mother Soave Palmerina. Male child named Giovanni. No public URL; the images are in the repository.",
    )
    add_source(
        id="src-1886-giovanni-borgese-birth",
        title="Misilmeri birth act 108, 1886, Giovanni Borgese",
        type="civil-record",
        date_covered="1886-02-18",
        url="https://www.familysearch.org/search/film/007101148?i=324",
        people=["giovanni-borgese-1886", "tommaso-borgese-misilmeri", "angela-portanova"],
        confidence="confirmed",
        body="FamilySearch film 007101148, image 325. Giovanni, born 18 February 1886, to Portanova Angela, wife of Borgese Tommaso, both resident in Misilmeri. The viewer link uses i=324 for that image.",
    )
    add_source(
        id="src-1905-giovanni-borgese-manifest",
        title="Passenger list, Giovanni Borgese, arrived June 12, 1905",
        type="manifest",
        date_covered="1905-06-12",
        url="https://www.familysearch.org/ark:/61903/1:1:JF73-KJC",
        people=["giovanni-borgese-1886", "antonino-borgese"],
        confidence="likely",
        body="Giovanni Borgese, age 19, residence Misilmeri, ship Equita from Naples. A brother Antonino is named. The image was not opened.",
    )
    add_source(
        id="src-1912-giovanni-borgese-manifest",
        title="Passenger list, Giovanni Borgese, arrived July 12, 1912",
        type="manifest",
        date_covered="1912-07-12",
        url="https://www.familysearch.org/ark:/61903/1:1:JJYH-S46",
        people=["giovanni-borgese-1886", "tommaso-borgese-misilmeri"],
        confidence="likely",
        body="Giovanni Borgese, age 26, single, residence Misilmeri, ship San Giorgio from Palermo. Father Tommaso Borgese. Cousin Giovanni Pisa. The image was not opened.",
    )
    add_source(
        id="src-1922-verdi-mariotti",
        title="New York passenger list, SS Giuseppe Verdi, arrived September 8, 1922",
        type="manifest",
        date_covered="1922-09-08",
        url="https://www.familysearch.org/ark:/61903/1:1:JNVJ-8QQ",
        people=["elisa-mariotti-1907", "maria-della-costanza", "enrico-mariotti-1878", "lucia-cherry"],
        confidence="confirmed",
        body="FamilySearch JNVJ-8QQ, image 916. Elisa, 15, residence Pesaro, father Enrico. On the line above is Maria Della Costanza. The relative left behind is the grandmother, Lucia Della Costanza of Pesaro. Also on the list, in an uncertain reading: Mariotti Versilia and Rafaela.",
    )
    add_source(
        id="src-1925-saracco-mariotti-marriage",
        title="New York City marriage index, August 30, 1925, Manhattan, certificate 22020",
        type="civil-record",
        date_covered="1925-08-30",
        url="https://www.familysearch.org/ark:/61903/1:1:247H-G2Z",
        people=["giovanni-saracco-1903", "elisa-mariotti-1907", "enrico-mariotti-1878", "maria-della-costanza", "angelo-saracco", "palmerina-soave"],
        confidence="confirmed",
        body="Index only. Elisa, 18, born Pesaro, parents Enrico and Maria Della Costanza. Giovanni Saracco, 22, born Castelnuovo Belbo, parents Angelo and Palmarina Soave. The certificate image was not available.",
    )
    add_source(
        id="src-1942-elisa-naturalization",
        title="Naturalization petition no. 350284, Eastern District of New York, about 1942",
        type="civil-record",
        date_covered="1942",
        url="https://www.familysearch.org/ark:/61903/1:1:6Y2X-1X89",
        people=["elisa-mariotti-1907", "giovanni-saracco-1903"],
        confidence="confirmed",
        body="The image was read. Born May 31, 1907, in Pesaro, Italy. Dressmaker. Husband John, born Castelnuovo Belbo. Married August 30, 1925, New York. Entered New York September 8, 1922, on the SS Giuseppe Verdi from Genoa. One child is named; that child is living, so the petition's living-person details are not copied here.",
    )
    add_source(
        id="src-1937-john-saracco-naturalization-index",
        title="John Saracco naturalization petition index, September 27, 1937",
        type="civil-record",
        date_covered="1937-09-27",
        url="https://www.familysearch.org/ark:/61903/1:1:6YLL-SXVT",
        people=["giovanni-saracco-1903", "elisa-mariotti-1907"],
        confidence="likely",
        body="Index entry naming Elisa as his spouse. Birthplace Pesaro for Elisa; John born in Castelnuovo Belbo. The petition image was not opened.",
    )
    add_source(
        id="src-ssdi-elisa-saracco",
        title="Social Security Death Index, Elise Saracco",
        type="civil-record",
        date_covered="1907-2010",
        url="https://www.familysearch.org/ark:/61903/1:1:VQ3C-5J3",
        people=["elisa-mariotti-1907"],
        confidence="confirmed",
        body="Born May 31, 1907, died August 28, 2010, Barnstable, Massachusetts. The Falmouth Enterprise issue date is August 31, 2010. Both dates stay: death day and publication day.",
    )
    add_source(
        id="src-1921-enrico-declaration",
        title="Enrico Mariotti declaration of intention, 1921, certificate 265029",
        type="civil-record",
        date_covered="1921",
        url="https://www.familysearch.org/ark:/61903/1:1:QPR1-53GF",
        people=["enrico-mariotti-1878", "maria-della-costanza"],
        confidence="likely",
        body="Index: born March 21, 1878, in Pesaro (spelled Pasaro), age 43, spouse Maria. The image was not opened. A later death-index note gives May 21, 1878. Both birth days stay.",
    )
    add_source(
        id="src-1930-census-enrico-mariotti",
        title="1930 U.S. census index, Manhattan, Enrico Marriotti household",
        type="census",
        date_covered="1930",
        url="https://www.familysearch.org/ark:/61903/1:1:X4K6-6R7",
        people=["enrico-mariotti-1878", "tessie-1930", "ralph-1930"],
        confidence="likely",
        body="Index only. Enrico 51; Ralph 19; Tessie 21; a garbled given name read as Goietto, 26. These index names are not treated as proved second names for Tersilla or Raphael.",
    )
    add_source(
        id="src-1940-census-saracco",
        title="1940 U.S. census index, Queens, Elisa and John Saracco",
        type="census",
        date_covered="1940",
        url="https://www.familysearch.org/ark:/61903/1:1:K7MB-LR5",
        people=["elisa-mariotti-1907", "giovanni-saracco-1903"],
        confidence="likely",
        body="Index entry for the Saracco household in Queens. Living household members are not copied here.",
    )
    add_source(
        id="src-1950-census-saracco",
        title="1950 U.S. census index, Queens Village",
        type="census",
        date_covered="1950",
        url="https://www.familysearch.org/ark:/61903/1:1:6XTY-37LZ",
        people=["elisa-mariotti-1907", "giovanni-saracco-1903"],
        confidence="likely",
        body="Index entry for the Saracco household in Queens Village. Living household members are not copied here.",
    )
    add_source(
        id="src-1934-elisa-return-trips",
        title="1934 passenger-list index entries for Elisa Saracco",
        type="manifest",
        date_covered="1934",
        url="https://www.familysearch.org/ark:/61903/1:1:24JC-JYT",
        people=["elisa-mariotti-1907"],
        confidence="likely",
        body="Index lines for return trips on the Rex (https://www.familysearch.org/ark:/61903/1:1:24JC-43C) and the Conte di Savoia. These are later crossings, not the 1922 arrival.",
    )
    add_source(
        id="src-cattolica-birth-indexes-1906-1907",
        title="Cattolica civil birth indexes, 1906 and 1907",
        type="civil-record",
        date_covered="1906-1907",
        url="https://www.familysearch.org/ark:/61903/3:1:3Q9M-CSQ2-W9YP-2",
        people=["elisa-mariotti-1907"],
        confidence="likely",
        body="No Mariotti on the M page of the 1906 index (https://www.familysearch.org/ark:/61903/3:1:3Q9M-CSQ2-W9T1-2) or the 1907 index. This supports a Pesaro birth more than a Cattolica birth. Late 1908 registrations were not checked.",
    )
    add_source(
        id="src-1958-thomas-gloria-marriage-index",
        title="New York City marriage-license index, 1958, Queens, license 5106",
        type="civil-record",
        date_covered="1958",
        url="https://sortedbyname.com/letter_b/borgese/index_7.html",
        people=["thomas-borgese-1929", "gloria-borgese"],
        confidence="likely",
        body="Groom Thomas Borgese and bride Gloria Babacco. Babacco is read as a slip for Saracco. The certificate image has not been seen.",
    )
    add_source(
        id="src-mbl-thomas-borgese",
        title="Marine Biological Laboratory historical person page for Thomas Borgese",
        type="civil-record",
        date_covered="1958-2001",
        url="https://history.archives.mbl.edu/people-and-courses/person/thomas-borgese",
        people=["thomas-borgese-1929"],
        confidence="confirmed",
        body="Entries from 1958 to 2001, and work tied to Lehman College.",
    )
    add_source(
        id="src-nana-call-2026-12-05",
        title="Gloria Borgese, phone call with Dante Borgese, December 5, 2026",
        type="interview",
        date_covered="2026-12-05",
        url="",
        people=["gloria-borgese", "lucia-cherry", "maria-della-costanza", "enrico-mariotti-1878", "elisa-mariotti-1907", "giovanni-saracco-1903", "angelo-saracco", "paul-borgese-1895", "josephine-farinella-1904"],
        confidence="family-story",
        body="Family stories from the December 5, 2026 call. Nana said her knowledge of the older generations comes from what her mother told her. Nothing from this call is treated as a record.",
    )
    add_source(
        id="src-nana-chat-2026-12-05",
        title="Gloria Borgese, follow-up through Dante Borgese, December 5, 2026",
        type="interview",
        date_covered="2026-12-05",
        url="",
        people=["rosalia-ocello", "borgese-ocello", "giuseppe-ocello", "mimmo-tubiolo"],
        confidence="family-story",
        body="Names added after the call: Rosalía's mother, maiden name Borgese, married name Ocello; husband Giuseppe Ocello. Rosalía, maiden name Ocello, married name Tubiolo; husband Mimmo.",
    )
    add_source(
        id="src-bwn-ep1-nana",
        title="Breakfast with Nana, episode 1, family heritage",
        type="podcast",
        date_covered="2024-08-18",
        url="https://www.youtube.com/watch?v=DiidqfQx7TU",
        people=["gloria-borgese", "lucia-cherry", "maria-della-costanza", "enrico-mariotti-1878", "elisa-mariotti-1907", "giovanni-saracco-1903", "palmerina-soave", "angelo-saracco"],
        confidence="family-story",
        body="YouTube, uploaded August 18, 2024. Quotes follow auto-captions. This video is not a record. Example timestamped lines: [Lucia's married name](https://youtu.be/DiidqfQx7TU?t=2287), [Palmarina Soave spelled](https://youtu.be/DiidqfQx7TU?t=2657), [Giovanni died in 1969](https://youtu.be/DiidqfQx7TU?t=2041).",
    )
    add_source(
        id="src-bwn-ep2-nana",
        title="Breakfast with Nana, episode 2, career, education, teaching",
        type="podcast",
        date_covered="2024-09-05",
        url="https://youtu.be/CMMEK5L47no",
        people=["gloria-borgese", "auntie-madeline", "jesse"],
        confidence="family-story",
        body="YouTube episode 2. [Auntie Madeline](https://youtu.be/CMMEK5L47no?t=4025). Living relatives are names only.",
    )
    add_source(
        id="src-bwn-ep3-nana",
        title="Breakfast with Nana, episode 3, Woods Hole, community, friendship",
        type="podcast",
        date_covered="2024-09-05",
        url="https://youtu.be/pR397qOv3m0",
        people=["gloria-borgese", "thomas-borgese-1929", "elisa-mariotti-1907", "giovanni-saracco-1903"],
        confidence="family-story",
        body="YouTube episode 3. [Came to Woods Hole as a bride, 1958](https://youtu.be/pR397qOv3m0?t=36). [Parents visited in 1958](https://youtu.be/pR397qOv3m0?t=284).",
    )
    add_source(
        id="src-bwn-ep4-nana",
        title="Breakfast with Nana, episode 4, World War II and prejudice",
        type="podcast",
        date_covered="2024-09-24",
        url="https://youtu.be/S3F1B7vPMyY",
        people=["gloria-borgese", "thomas-borgese-1929", "elisa-mariotti-1907", "giovanni-saracco-1903", "enrico-mariotti-1878"],
        confidence="family-story",
        body="YouTube episode 4. [Parents married, she thinks, in 1925](https://youtu.be/S3F1B7vPMyY?t=194). [Grandfather's death timing](https://youtu.be/S3F1B7vPMyY?t=291). [Tom died in 2005](https://youtu.be/S3F1B7vPMyY?t=2936).",
    )
    add_source(
        id="src-bwn-ep5-nana",
        title="Breakfast with Nana, episode 5, blackouts, 9/11, family traditions",
        type="podcast",
        date_covered="2024-10-01",
        url="https://youtu.be/-fDU4qgpLS4",
        people=["gloria-borgese", "thomas-borgese-1929", "elisa-mariotti-1907", "giovanni-saracco-1903", "josephine-farinella-1904", "joan-ripple", "paul-borgese", "joanne-farinella-side"],
        confidence="family-story",
        body="YouTube episode 5. [Elisa in the 1965 blackout](https://youtu.be/-fDU4qgpLS4?t=343). [Naming tradition](https://youtu.be/-fDU4qgpLS4?t=2393). [How Joan was named](https://youtu.be/-fDU4qgpLS4?t=2489). [Son named Paul](https://youtu.be/-fDU4qgpLS4?t=2668).",
    )
    add_source(
        id="src-bwn-live-nana",
        title="Live with No Regrets, Gloria Borgese",
        type="podcast",
        date_covered="2024-10-22",
        url="https://youtu.be/7n_GKS4Ty1Y",
        people=["gloria-borgese", "giovanni-saracco-1903", "elisa-mariotti-1907"],
        confidence="family-story",
        body="YouTube live episode. [Father taught her to dance](https://youtu.be/7n_GKS4Ty1Y?t=2834). [Mother died at 103](https://youtu.be/7n_GKS4Ty1Y?t=3225).",
    )
    add_source(
        id="src-bwn-holiday-nana",
        title="Breakfast with Nana Holiday Special",
        type="podcast",
        date_covered="2024-12-18",
        url="https://youtu.be/YDgsYOMEG3g",
        people=["gloria-borgese", "paul-borgese-1895", "giovanni-saracco-1903", "josephine-farinella-1904", "thomas-borgese-1929"],
        confidence="family-story",
        body="YouTube Holiday Special. Auto-captions. The line at 8:14 is the one quote already checked for speaker: Nana says [December 18th was Grandpa's birthday](https://youtu.be/YDgsYOMEG3g?t=494). Records say December 15. Both stay. [Tree kept until Epiphany](https://youtu.be/YDgsYOMEG3g?t=544).",
    )
    add_source(
        id="src-dad-ancestry-tree",
        title="Ancestry Borgese Family Tree, read December 9, 2026",
        type="family-tree",
        date_covered="2021-01-17",
        url="https://www.ancestry.com/family-tree/tree/173495800/listofallpeople?rows=50",
        people=["thomas-borgese-1929", "paul-borgese-1895", "josephine-farinella-1904", "giovanni-saracco-1903", "elisa-mariotti-1907", "enrico-mariotti-1878", "maria-della-costanza"],
        confidence="likely",
        body="A user tree, not a record. Tree facts stay likely until attached sources are checked. Conflicts with records are kept. The tree gives Paul a December 18 birthday; records say December 15.",
    )
    add_source(
        id="src-myheritage-brother-tree",
        title="MyHeritage Borgese Family Tree 1, read December 5, 2026",
        type="family-tree",
        date_covered="2026-12-05",
        url="https://www.myheritage.com/family-sites/borgese/OYYV6S6UAWKBFWVFICDV2LFSGMHDEFI",
        people=["gio-borgese", "andrew-borgese", "jeanne-collins", "thomas-borgese-1929", "gloria-borgese"],
        confidence="family-story",
        body="Relative's tree. No notes or sources were attached in the list that was read. Living people are names only.",
    )
    add_source(
        id="src-gio-castelnuovo-graves",
        title="Castelnuovo Belbo cemetery photographs shared by Gio Borgese, December 2026",
        type="gravestone",
        date_covered="2026-12",
        url="",
        people=["gio-borgese", "palmerina-soave", "angelo-saracco", "giovanni-saracco-1903"],
        confidence="likely",
        body="Thirty-five photographs from the cemetery in Castelnuovo Belbo. No stone in this set names Saracco, Palmarina, Ronga, Pasqualina, Dina, or Pierino. Soave stones are possible natal-family leads only. None is proven to be our family.",
    )
    add_source(
        id="src-joan-facebook-cousin-lead",
        title="Facebook cousin lead reported by Joan Ripple, December 20, 2026",
        type="facebook",
        date_covered="2026-12-20",
        url="",
        people=["joan-ripple", "anna-borgese-misilmeri", "paul-borgese", "gio-borgese", "thomas-borgese-1929"],
        confidence="family-story",
        body="Joan Ripple said a Facebook profile is her father's first cousins. The profile is for Anna Borgese, who lives in and is from Misilmeri. Being Facebook friends does not prove the family link. Living people's profile URLs and personal details are not copied here.",
    )
    add_source(
        id="src-dna-match-leads",
        title="DNA match leads listed for a family call, December 10, 2026",
        type="dna-match",
        date_covered="2026-12-10",
        url="",
        people=["andrew-borgese", "rosalia-farinella-1877", "palmerina-soave", "pasqualina-saracco"],
        confidence="likely",
        body="Match names and research questions only. Kit numbers and centimorgan counts stay out of this public layer. No one was contacted.",
    )
    add_source(
        id="src-misilmeri-birth-indexes",
        title="Misilmeri civil registers, Tribunale film 1915961, births indexes read",
        type="civil-record",
        date_covered="1884-1892",
        url="https://www.familysearch.org/ark:/61903/3:1:3QS7-997B-KJ9Q?cc=2051639",
        people=["tommaso-borgese-misilmeri", "angela-portanova"],
        confidence="confirmed",
        body="The about-1884 births index and the 1892 births index were read. No child of Tommaso Borgese and Angela Portanova was found in those two indexes. That is not a negative for other years.",
    )
    add_source(
        id="src-dante-noni-name",
        title="Dante Borgese, December 6, 2026, family name Noni for Elisa",
        type="interview",
        date_covered="2026-12-06",
        url="",
        people=["elisa-mariotti-1907", "dante-borgese"],
        confidence="family-story",
        body="The family called Elisa Noni. This is a family story, not a record.",
    )

    # --- people: deceased ---
    def deceased(pid, name, parents, spouses, children, places, sources, confidence, body, **extra):
        meta = {
            "id": pid,
            "name": name,
            "living": False,
            "parents": parents,
            "spouses": spouses,
            "children": children,
            "places": places,
            "sources": sources,
            "confidence": confidence,
        }
        meta.update({k: v for k, v in extra.items() if v})
        add_person(body=body, **meta)

    def living(pid, name, parents, spouses, children, places, sources, confidence, body):
        add_person(
            id=pid,
            name=name,
            living=True,
            parents=parents,
            spouses=spouses,
            children=children,
            places=places,
            sources=sources,
            confidence=confidence,
            body=body,
        )

    deceased(
        "lucia-cherry",
        "Lucia Cherry (years unknown)",
        [],
        ["della-costanza-husband"],
        ["maria-della-costanza"],
        ["Pesaro"],
        ["src-nana-call-2026-12-05", "src-bwn-ep1-nana", "src-1922-verdi-mariotti"],
        "family-story",
        "Nana's great-grandmother on her mother's side. Nana spelled the first name L-U-C-I-A. She started the last name as C-E and was cut off, so Cherry may not be the full spelling. The 1922 passenger list names a grandmother Lucia Della Costanza of Pesaro. That married-name form is confirmed on the list. Birth and death dates are not in a record we have.",
    )
    deceased(
        "della-costanza-husband",
        "Della Costanza (years unknown)",
        [],
        ["lucia-cherry"],
        ["maria-della-costanza"],
        [],
        ["src-nana-call-2026-12-05", "src-bwn-ep1-nana"],
        "family-story",
        "Lucia Cherry's husband. First name not remembered. In the 2024 video Nana said his last name was Della Costanza. On the December 5, 2026 call she said she knew nothing about him.",
    )
    deceased(
        "maria-della-costanza",
        "Maria Della Costanza (d. 1959)",
        ["lucia-cherry", "della-costanza-husband"],
        ["enrico-mariotti-1878"],
        ["guido-mariotti-1904", "elisa-mariotti-1907", "tersilla-mariotti", "raphael-mariotti-1911", "tessie-1930", "ralph-1930"],
        ["Pesaro", "Cattolica", "New York"],
        ["src-1922-verdi-mariotti", "src-1925-saracco-mariotti-marriage", "src-nana-call-2026-12-05", "src-dad-ancestry-tree"],
        "confirmed",
        "Nana's grandmother. Maiden name Della Costanza, married name Mariotti. The 1922 passenger list and the 1925 marriage index confirm the name. Nana said she died in 1959. Dad's Ancestry tree gives April 10, 1959, Flushing, New York; that tree date is likely, not a record we opened. Birthplace Cattolica is a family story. The passenger list gives Pesaro as last residence.",
        death_date="1959",
        death_place="New York",
    )
    deceased(
        "enrico-mariotti-1878",
        "Enrico Mariotti (1878-1939)",
        ["fortunato-mariotti", "filomena-mariotti"],
        ["maria-della-costanza"],
        ["guido-mariotti-1904", "elisa-mariotti-1907", "tersilla-mariotti", "raphael-mariotti-1911", "tessie-1930", "ralph-1930"],
        ["Pesaro", "New York", "Connecticut"],
        ["src-1921-enrico-declaration", "src-1922-verdi-mariotti", "src-1925-saracco-mariotti-marriage", "src-dad-ancestry-tree", "src-bwn-ep4-nana"],
        "confirmed",
        "Nana's maternal grandfather, also called Henry. The 1921 declaration index says born March 21, 1878, in Pesaro. A death-index note gives May 21, 1878. Both days stay. Dad's Ancestry tree and a New York death index give death on May 12, 1939, in Queens; the death image was not fully opened, so the death date stays likely. Nana said she thinks he died when she was a child; that timing is a family story and is not turned into a year here.",
        birth_date="1878-03-21",
        birth_place="Pesaro, Italy",
        death_date="1939-05-12",
        death_place="Queens, New York",
    )
    deceased(
        "fortunato-mariotti",
        "Fortunato Mariotti (years unknown)",
        [],
        ["filomena-mariotti"],
        ["enrico-mariotti-1878"],
        [],
        ["src-dad-ancestry-tree"],
        "likely",
        "Named as Enrico Mariotti's father on the New York City death index cited by Dad's Ancestry tree. The image was not opened. No dates of his own are in the notes.",
    )
    deceased(
        "filomena-mariotti",
        "Filomena Mariotti (years unknown)",
        [],
        ["fortunato-mariotti"],
        ["enrico-mariotti-1878"],
        [],
        ["src-dad-ancestry-tree"],
        "likely",
        "Named as Enrico Mariotti's mother on the New York City death index cited by Dad's Ancestry tree. Her surname at birth is not in the notes.",
    )
    deceased(
        "guido-mariotti-1904",
        "Guido Mariotti (1904-1990)",
        ["enrico-mariotti-1878", "maria-della-costanza"],
        [],
        [],
        ["Pesaro", "Astoria, New York"],
        ["src-nana-call-2026-12-05", "src-bwn-ep1-nana", "src-dad-ancestry-tree"],
        "family-story",
        "One of the four Mariotti children named by Nana. Dad's Ancestry tree gives birth September 28, 1904, Pesaro, and death June 25, 1990, Astoria. Those tree dates are likely at best.",
        birth_date="1904-09-28",
        birth_place="Pesaro, Italy",
        death_date="1990-06-25",
        death_place="Astoria, New York",
    )
    deceased(
        "tersilla-mariotti",
        "Tersilla Mariotti (d. 1987)",
        ["enrico-mariotti-1878", "maria-della-costanza"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05", "src-bwn-ep1-nana", "src-dad-ancestry-tree"],
        "family-story",
        "Nana's aunt. Always called Pina. Married name not remembered. Dad's Ancestry tree gives about 1909 and death April 1987. A 1930 census index name Tessie is not treated as proved to be Tersilla.",
        death_date="1987-04",
    )
    deceased(
        "raphael-mariotti-1911",
        "Raphael Mariotti (1911-1962)",
        ["enrico-mariotti-1878", "maria-della-costanza"],
        [],
        [],
        ["Las Vegas"],
        ["src-nana-call-2026-12-05", "src-bwn-ep1-nana", "src-dad-ancestry-tree"],
        "family-story",
        "Nana's uncle. Always called Pino. Dad's Ancestry tree gives birth November 10, 1911, and death November 14, 1962, Las Vegas. A 1930 census index name Ralph is not treated as proved to be Raphael.",
        birth_date="1911-11-10",
        death_date="1962-11-14",
        death_place="Las Vegas",
    )
    deceased(
        "tessie-1930",
        "Tessie (1930 census index)",
        ["enrico-mariotti-1878", "maria-della-costanza"],
        [],
        [],
        ["Manhattan, New York"],
        ["src-1930-census-enrico-mariotti"],
        "likely",
        "A name on the 1930 census index for Enrico Marriotti's household. Not treated as a proved second name for Tersilla Mariotti.",
    )
    deceased(
        "ralph-1930",
        "Ralph (1930 census index)",
        ["enrico-mariotti-1878", "maria-della-costanza"],
        [],
        [],
        ["Manhattan, New York"],
        ["src-1930-census-enrico-mariotti"],
        "likely",
        "A name on the 1930 census index for Enrico Marriotti's household. Not treated as a proved second name for Raphael Mariotti.",
    )
    deceased(
        "elisa-mariotti-1907",
        "Elisa Mariotti (1907-2010)",
        ["enrico-mariotti-1878", "maria-della-costanza"],
        ["giovanni-saracco-1903"],
        ["gloria-borgese"],
        ["Pesaro", "New York", "Falmouth, Massachusetts"],
        ["src-1942-elisa-naturalization", "src-1922-verdi-mariotti", "src-1925-saracco-mariotti-marriage", "src-2010-elisa-saracco-obit", "src-ssdi-elisa-saracco", "src-dante-noni-name"],
        "confirmed",
        "Nana's mother, called Lisa and Noni. Born May 31, 1907, Pesaro, on her naturalization petition. Arrived New York September 8, 1922, on the Giuseppe Verdi. Married Giovanni Saracco August 30, 1925. Died August 28, 2010. The Falmouth Enterprise issue date is August 31, 2010.",
        birth_date="1907-05-31",
        birth_place="Pesaro, Italy",
        death_date="2010-08-28",
        death_place="Falmouth, Massachusetts",
    )
    deceased(
        "francesco-saracco",
        "Francesco Saracco (d. before 1903)",
        [],
        [],
        ["angelo-saracco"],
        [],
        ["src-1903-giovanni-saracco-birth"],
        "confirmed",
        "Named as the late father of Angelo Saracco on Giovanni Saracco's 1903 birth act. No other dates are in the notes.",
        death_date="before 1903-06-07",
    )
    deceased(
        "angelo-saracco",
        "Angelo Saracco (b. about 1870)",
        ["francesco-saracco"],
        ["palmerina-soave"],
        ["pierino-saracco", "saracco-sister-oldest", "giovanni-saracco-1903", "pasqualina-saracco", "dina-saracco"],
        ["Castelnuovo Belbo"],
        ["src-1903-giovanni-saracco-birth", "src-1925-saracco-mariotti-marriage", "src-nana-call-2026-12-05", "src-bwn-ep1-nana"],
        "confirmed",
        "Father of Giovanni Saracco. On the 1903 birth act he is 33, a blacksmith, son of the late Francesco, living in Castelnuovo Belbo. Nana said he was an outsider to the town and that he died during a family stay there. The calendar year of death was not given.",
        birth_date="about 1869 or 1870",
        birth_place="not named on the 1903 act",
        death_place="Castelnuovo Belbo, Italy",
    )
    deceased(
        "palmerina-soave",
        "Palmerina Soave (years unknown)",
        [],
        ["angelo-saracco"],
        ["pierino-saracco", "saracco-sister-oldest", "giovanni-saracco-1903", "pasqualina-saracco", "dina-saracco"],
        ["Castelnuovo Belbo"],
        ["src-1903-giovanni-saracco-birth", "src-1925-saracco-mariotti-marriage", "src-bwn-ep1-nana"],
        "confirmed",
        "Mother of Giovanni Saracco. The 1903 birth act spells the name Soave Palmerina. The 1925 marriage index spells Palmarina Soave. Nana spelled Soave on camera. Birth and death dates are not in a record we have. Her father is not named on Giovanni's birth act.",
    )
    deceased(
        "giovanni-saracco-1903",
        "Giovanni Saracco (1903-1969)",
        ["angelo-saracco", "palmerina-soave"],
        ["elisa-mariotti-1907"],
        ["gloria-borgese"],
        ["Castelnuovo Belbo", "New York"],
        ["src-1903-giovanni-saracco-birth", "src-1925-saracco-mariotti-marriage", "src-2010-elisa-saracco-obit", "src-bwn-ep1-nana", "src-dad-ancestry-tree"],
        "confirmed",
        "Nana's father, known as John. Born June 4, 1903, Castelnuovo Belbo. Married Elisa Mariotti August 30, 1925. Elisa's 2010 obituary says John Saracco died in 1969. Nana also said he died in 1969. Dad's Ancestry tree gives July 22, 1969; that day is likely, not a record we opened.",
        birth_date="1903-06-04",
        birth_place="Castelnuovo Belbo, Italy",
        death_date="1969",
        death_place="United States",
    )
    deceased(
        "pierino-saracco",
        "Pierino Saracco (years unknown)",
        ["angelo-saracco", "palmerina-soave"],
        [],
        [],
        ["Castelnuovo Belbo", "Argentina"],
        ["src-nana-call-2026-12-05", "src-bwn-ep1-nana"],
        "family-story",
        "Older brother of Giovanni, called Peter and Pino. Nana said he emigrated to Argentina and had a cardboard-box factory. She did not say in one sentence that Pierino is the Argentina brother; that identification is likely.",
    )
    deceased(
        "saracco-sister-oldest",
        "Saracco sister (oldest, years unknown)",
        ["angelo-saracco", "palmerina-soave"],
        [],
        [],
        ["Castelnuovo Belbo", "United States"],
        ["src-nana-call-2026-12-05", "src-bwn-ep1-nana"],
        "family-story",
        "Oldest Saracco sister. Given name not remembered. Nana said she came to the United States before Giovanni, married, and later returned and built a house in the home town.",
    )
    deceased(
        "pasqualina-saracco",
        "Pasqualina Saracco (years unknown)",
        ["angelo-saracco", "palmerina-soave"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05", "src-dna-match-leads"],
        "family-story",
        "Named by Nana as a Saracco sister. Married name not remembered. A DNA-match lead asks about a Pasqualina Saracco; that lead is not proved to be this person.",
    )
    deceased(
        "dina-saracco",
        "Dina Saracco (years unknown)",
        ["angelo-saracco", "palmerina-soave"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05"],
        "family-story",
        "Youngest Saracco sister, married name Ronga. Nana first spelled the married name R-O-M-G-A, later R-O-N-G-A.",
    )
    deceased(
        "tommaso-borgese-misilmeri",
        "Tommaso Borgese (Misilmeri)",
        [],
        ["angela-portanova"],
        ["giovanni-borgese-1886", "paul-borgese-1895", "paul-sibling-unknown"],
        ["Misilmeri"],
        ["src-1886-giovanni-borgese-birth", "src-1921-sofia-paolo-borgese", "src-1927-paul-josephine-marriage"],
        "confirmed",
        "Father of Paul Borgese, named on the 1921 arrival list and the 1927 marriage record. Also named as father of Giovanni on the 1886 Misilmeri birth act. Years of his own birth and death are not in the notes.",
        birth_place="Misilmeri, Palermo, Italy",
    )
    deceased(
        "angela-portanova",
        "Angela Portanova (Misilmeri)",
        [],
        ["tommaso-borgese-misilmeri"],
        ["giovanni-borgese-1886", "paul-borgese-1895", "paul-sibling-unknown"],
        ["Misilmeri"],
        ["src-1886-giovanni-borgese-birth", "src-1927-paul-josephine-marriage"],
        "confirmed",
        "Mother of Paul Borgese, named on the 1927 marriage record. Named as Portanova Angela on Giovanni's 1886 birth act.",
        birth_place="Misilmeri, Palermo, Italy",
    )
    deceased(
        "giovanni-borgese-1886",
        "Giovanni Borgese (b. 1886)",
        ["tommaso-borgese-misilmeri", "angela-portanova"],
        [],
        [],
        ["Misilmeri"],
        ["src-1886-giovanni-borgese-birth", "src-1905-giovanni-borgese-manifest", "src-1912-giovanni-borgese-manifest"],
        "confirmed",
        "Born February 18, 1886, Misilmeri, to Tommaso Borgese and Angela Portanova. Paul named the same parents, so Giovanni is likely Paul's brother. Death year is unknown.",
        birth_date="1886-02-18",
        birth_place="Misilmeri, Palermo, Italy",
    )
    deceased(
        "antonino-borgese",
        "Antonino Borgese (Misilmeri, years unknown)",
        [],
        [],
        [],
        ["Misilmeri"],
        ["src-1905-giovanni-borgese-manifest"],
        "likely",
        "Named as a brother on Giovanni Borgese's 1905 arrival list. Possible brother of Paul. Not proved.",
    )
    deceased(
        "carlo-mirto",
        "Carlo Mirto (years unknown)",
        [],
        [],
        [],
        [],
        ["src-1921-sofia-paolo-borgese"],
        "confirmed",
        "Named as a cousin on Paolo Borgese's 1921 passenger list. No other facts are in the notes.",
    )
    deceased(
        "paul-sibling-unknown",
        "Paul Borgese sibling (unnamed, years unknown)",
        ["tommaso-borgese-misilmeri", "angela-portanova"],
        [],
        ["borgese-ocello"],
        [],
        ["src-nana-call-2026-12-05"],
        "family-story",
        "Nana said Rosalía's mother was Paul Borgese's niece, so Paul had at least one brother or sister. She did not know which.",
    )
    deceased(
        "paul-borgese-1895",
        "Paul Borgese (1895-1979)",
        ["tommaso-borgese-misilmeri", "angela-portanova"],
        ["josephine-farinella-1904"],
        ["thomas-borgese-1929"],
        ["Misilmeri", "New York", "Hackensack, New Jersey"],
        ["src-1938-paul-borgese-naturalization", "src-1921-sofia-paolo-borgese", "src-1927-paul-josephine-marriage", "src-1942-draft-paul-borgese", "src-ssdi-paul-borgese", "src-bwn-holiday-nana", "src-dad-ancestry-tree"],
        "confirmed",
        "Father of Thomas Borgese. Records give birth December 15, 1895, Misilmeri. The family and Dad's Ancestry tree say December 18. Both stay. Arrived New York February 3, 1921, on the Sofia. Married Josephine Farinella April 24, 1927. Died January 1979. An Ancestry citation gives January 13, 1979; that day is likely, not a record we opened.",
        birth_date="1895-12-15",
        birth_place="Misilmeri, Palermo, Italy",
        death_date="1979-01",
        death_place="Hackensack, New Jersey",
    )
    deceased(
        "francesco-farinella",
        "Francesco Farinella (b. about 1871)",
        [],
        ["rosa-leone"],
        ["josephine-farinella-1904", "francis-farinella", "nympha-farinella", "mary-farinella", "florence-farinella", "anthony-farinella", "farinella-brother-1", "farinella-brother-2"],
        ["Italy", "New York"],
        ["src-dad-ancestry-tree"],
        "likely",
        "Named as Josephine's father on the New York City birth index cited by Dad's Ancestry tree. Census citations on that tree give about 1871 or about 1875. The town in Italy is not named. The other children are Nana's list or tree names; it is not proved that he was the father of each of them.",
        birth_date="about 1871",
        birth_place="Italy",
    )
    deceased(
        "rosa-leone",
        "Rosa Leone (b. about 1880)",
        [],
        ["francesco-farinella"],
        ["josephine-farinella-1904", "francis-farinella", "nympha-farinella", "mary-farinella", "florence-farinella", "anthony-farinella", "farinella-brother-1", "farinella-brother-2"],
        ["Italy", "New York"],
        ["src-1950-census-borgese", "src-dad-ancestry-tree"],
        "likely",
        "The 1950 census lists Rose Farrinella, born in Italy, with Paul Borgese as her son-in-law. Dad's Ancestry tree names Rosa Leone as Josephine's mother. The 1950 census supports the mother-in-law link. The other children are Nana's list; it is not proved that Rose was the mother of each of them.",
        birth_date="about 1880",
        birth_place="Italy",
    )
    deceased(
        "josephine-farinella-1904",
        "Josephine Farinella (1904-1993)",
        ["francesco-farinella", "rosa-leone"],
        ["paul-borgese-1895"],
        ["thomas-borgese-1929"],
        ["New York", "Hackensack, New Jersey"],
        ["src-1938-paul-borgese-naturalization", "src-1927-paul-josephine-marriage", "src-1940-census-borgese", "src-1950-census-borgese", "src-2005-thomas-borgese-obit", "src-dad-ancestry-tree"],
        "confirmed",
        "Mother of Thomas Borgese. The 1938 petition says she was born in New York on January 18, 1904. The 1927 marriage index gives age 33, born about 1894. Both stay. Dad's Ancestry tree gives death February 20, 1993, Hackensack; that tree date is likely.",
        birth_date="1904-01-18",
        birth_place="New York",
        death_date="1993-02-20",
        death_place="Hackensack, New Jersey",
    )
    deceased(
        "francis-farinella",
        "Francis Farinella (years unknown)",
        ["francesco-farinella", "rosa-leone"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05"],
        "family-story",
        "Named by Nana as one of Josephine's sisters. She warned she might need to fill in blanks.",
    )
    deceased(
        "nympha-farinella",
        "Nympha Farinella (years unknown)",
        ["francesco-farinella", "rosa-leone"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05", "src-dad-ancestry-tree"],
        "family-story",
        "Named by Nana as one of Josephine's sisters. Dad's Ancestry tree also lists a Nympha with a question mark.",
    )
    deceased(
        "mary-farinella",
        "Mary Farinella (years unknown)",
        ["francesco-farinella", "rosa-leone"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05", "src-dad-ancestry-tree"],
        "family-story",
        "Named by Nana as one of Josephine's sisters. Census citations on Dad's Ancestry tree also list a Mary.",
    )
    deceased(
        "florence-farinella",
        "Florence Farinella (years unknown)",
        ["francesco-farinella", "rosa-leone"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05", "src-dad-ancestry-tree"],
        "family-story",
        "Named by Nana as one of Josephine's sisters. Dad's Ancestry tree lists Florence / Provedencia.",
    )
    deceased(
        "anthony-farinella",
        "Anthony Farinella (years unknown)",
        ["francesco-farinella", "rosa-leone"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05", "src-1938-paul-borgese-naturalization"],
        "likely",
        "Nana named Anthony as one of Josephine's brothers. An Anthony Farinella witnessed Paul's 1938 petition. That the witness is the same brother is likely, not proved.",
    )
    deceased(
        "farinella-brother-1",
        "Farinella brother (unnamed, years unknown)",
        ["francesco-farinella", "rosa-leone"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05"],
        "family-story",
        "Nana said Josephine had three brothers. She named Anthony and could not bring the other two names back.",
    )
    deceased(
        "farinella-brother-2",
        "Farinella brother (unnamed second, years unknown)",
        ["francesco-farinella", "rosa-leone"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05"],
        "family-story",
        "The second unnamed Farinella brother from Nana's December 5, 2026 list.",
    )
    deceased(
        "joanne-farinella-side",
        "Joanne (Farinella side, years unknown)",
        [],
        [],
        [],
        [],
        ["src-bwn-ep5-nana"],
        "family-story",
        "A child in the family of a sister of Josephine Farinella, who died young. Part of the story of how Joan Ripple got her name.",
    )
    deceased(
        "thomas-borgese-1929",
        "Thomas Borgese (1929-2005)",
        ["paul-borgese-1895", "josephine-farinella-1904"],
        ["gloria-borgese"],
        ["joan-ripple", "paul-borgese", "andrew-borgese"],
        ["New York", "Woods Hole, Massachusetts"],
        ["src-numident-thomas-borgese", "src-1938-paul-borgese-naturalization", "src-2005-thomas-borgese-obit", "src-1940-census-borgese", "src-mbl-thomas-borgese"],
        "confirmed",
        "Only child of Paul and Josephine Borgese. Birth in January 1929, New York City. The petition and one Social Security line say January 21; another Social Security line says January 11. Both stay. Died June 8, 2005. A funeral-home page title says June 6; that conflict stays. Married Gloria Borgese.",
        birth_date="1929-01",
        birth_place="New York City",
        death_date="2005-06-08",
        death_place="New York City and Woods Hole, Massachusetts",
    )
    deceased(
        "thomas-borgese-1915",
        "Thomas Borgese (1915-1972)",
        [],
        [],
        [],
        ["Palermo", "Hackensack, New Jersey"],
        ["src-dad-ancestry-tree"],
        "likely",
        "A different Thomas Borgese, born February 25, 1915, Palermo, died October 1972, buried in Hackensack. Link to our family is unproven. He is not the father of Thomas Borgese (1929-2005).",
        birth_date="1915-02-25",
        birth_place="Palermo, Italy",
        death_date="1972-10",
        death_place="Hackensack, New Jersey",
    )
    deceased(
        "auntie-madeline",
        "Auntie Madeline (d. before 2024)",
        [],
        [],
        [],
        [],
        ["src-bwn-ep2-nana"],
        "family-story",
        "Named on Breakfast with Nana episode 2. Dante called her his mother's aunt. The podcast does not say which side of the family. She had died before that episode.",
        death_date="before 2024",
    )
    deceased(
        "rosalia-farinella-1877",
        "Rosalia Farinella (1877-1955)",
        [],
        [],
        [],
        [],
        ["src-dna-match-leads"],
        "likely",
        "Named in a DNA-match question. Place in the Farinella line is not settled in the notes.",
        birth_date="1877",
        death_date="1955",
    )
    deceased(
        "anna-borgese-early-1900s",
        "Anna Borgese (early 1900s, not ours)",
        [],
        [],
        [],
        ["Misilmeri"],
        ["src-joan-facebook-cousin-lead"],
        "likely",
        "A researcher's grandmother on Sicilian Family Tree, raised in Misilmeri, came to America around 1910 or 1911. Not linked to Anna Borgese of Misilmeri in the living generation.",
        birth_place="Misilmeri, Italy",
    )

    # living people: names and family links only
    living(
        "gloria-borgese",
        "Gloria Borgese",
        ["giovanni-saracco-1903", "elisa-mariotti-1907"],
        ["thomas-borgese-1929"],
        ["joan-ripple", "paul-borgese", "andrew-borgese"],
        [],
        ["src-2010-elisa-saracco-obit", "src-2005-thomas-borgese-obit", "src-nana-call-2026-12-05", "src-bwn-ep1-nana"],
        "confirmed",
        "Daughter of Giovanni Saracco and Elisa Mariotti. Married Thomas Borgese. Also called Nana. Living: name and family links only.",
    )
    living(
        "joan-ripple",
        "Joan Ripple",
        ["thomas-borgese-1929", "gloria-borgese"],
        ["john-ripple"],
        [],
        [],
        ["src-2005-thomas-borgese-obit", "src-2010-elisa-saracco-obit", "src-joan-facebook-cousin-lead"],
        "confirmed",
        "Daughter of Thomas Borgese and Gloria Borgese. Named in the 2005 and 2010 obituaries. Living: name and family links only.",
    )
    living(
        "john-ripple",
        "John Ripple",
        [],
        ["joan-ripple"],
        [],
        [],
        ["src-dad-ancestry-tree"],
        "likely",
        "Married to Joan Ripple. Dad's Ancestry tree lists John W Ripple. Living: name and family links only.",
    )
    living(
        "paul-borgese",
        "Paul Borgese",
        ["thomas-borgese-1929", "gloria-borgese"],
        [],
        [],
        [],
        ["src-2005-thomas-borgese-obit", "src-bwn-ep5-nana", "src-joan-facebook-cousin-lead"],
        "confirmed",
        "Son of Thomas Borgese and Gloria Borgese. Named in the 2005 obituary. Not the same person as Paul Borgese (1895-1979). Living: name and family links only.",
    )
    living(
        "andrew-borgese",
        "Andrew Borgese",
        ["thomas-borgese-1929", "gloria-borgese"],
        ["jeanne-collins"],
        ["gio-borgese", "dante-borgese"],
        [],
        ["src-2005-thomas-borgese-obit", "src-myheritage-brother-tree"],
        "confirmed",
        "Son of Thomas Borgese and Gloria Borgese. The 2005 obituary names Andrew P. Borgese. Living: name and family links only.",
    )
    living(
        "jeanne-collins",
        "Jeanne Marie Collins",
        [],
        ["andrew-borgese"],
        ["gio-borgese", "dante-borgese"],
        [],
        ["src-myheritage-brother-tree"],
        "family-story",
        "Named on Gio Borgese's MyHeritage tree as married to Andrew Borgese. Living flags on that tree are unreliable, so she is treated as living: name and family links only.",
    )
    living(
        "gio-borgese",
        "Gio Borgese",
        ["andrew-borgese", "jeanne-collins"],
        [],
        [],
        [],
        ["src-myheritage-brother-tree", "src-gio-castelnuovo-graves", "src-joan-facebook-cousin-lead"],
        "family-story",
        "Son of Andrew Borgese. Also called Giovanni. Shared the Castelnuovo Belbo cemetery photographs. Living: name and family links only.",
    )
    living(
        "dante-borgese",
        "Dante Borgese",
        ["andrew-borgese", "jeanne-collins"],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05", "src-bwn-ep1-nana"],
        "family-story",
        "Son of Andrew Borgese. Brother of Gio Borgese. Living: name and family links only.",
    )
    living(
        "anna-borgese-misilmeri",
        "Anna Borgese",
        [],
        [],
        [],
        ["Misilmeri"],
        ["src-joan-facebook-cousin-lead"],
        "family-story",
        "Joan Ripple said this is her father's first cousins. The exact link to Thomas Borgese is not proved. Living: name and family links only.",
    )
    living(
        "borgese-ocello",
        "Borgese Ocello",
        ["paul-sibling-unknown"],
        ["giuseppe-ocello"],
        ["rosalia-ocello"],
        [],
        ["src-nana-call-2026-12-05", "src-nana-chat-2026-12-05"],
        "family-story",
        "Nana said Rosalía's mother was Paul Borgese's niece. Maiden name Borgese, married name Ocello. First name not remembered. Treated as living: name and family links only.",
    )
    living(
        "giuseppe-ocello",
        "Giuseppe Ocello",
        [],
        ["borgese-ocello"],
        ["rosalia-ocello"],
        [],
        ["src-nana-chat-2026-12-05"],
        "family-story",
        "Named as Rosalía's father. Treated as living: name and family links only.",
    )
    living(
        "rosalia-ocello",
        "Rosalia Ocello",
        ["borgese-ocello", "giuseppe-ocello"],
        ["mimmo-tubiolo"],
        [],
        [],
        ["src-nana-call-2026-12-05", "src-nana-chat-2026-12-05", "src-bwn-ep5-nana"],
        "family-story",
        "Also spelled Rosalía and Rosalie. Married Mimmo Tubiolo. Thomas Borgese and Gloria Borgese were her godparents. Living: name and family links only.",
    )
    living(
        "mimmo-tubiolo",
        "Mimmo Tubiolo",
        [],
        ["rosalia-ocello"],
        [],
        [],
        ["src-nana-chat-2026-12-05"],
        "family-story",
        "Named as Rosalia Ocello's husband. Nana thinks Mimmo is a nickname. Living: name and family links only.",
    )
    living(
        "lucci",
        "Lucci",
        [],
        [],
        [],
        [],
        ["src-nana-call-2026-12-05", "src-bwn-ep1-nana"],
        "family-story",
        "Named as Lucci or Luchi. Likely a grandchild. The notes do not say which parent. Living: name only.",
    )
    living(
        "joe-cousin",
        "Joe",
        [],
        [],
        [],
        [],
        ["src-bwn-ep1-nana"],
        "family-story",
        "A cousin on the Mariotti side. No last name was given. Living: name only.",
    )
    living(
        "fran-cousin",
        "Fran",
        [],
        [],
        [],
        [],
        ["src-bwn-ep1-nana"],
        "family-story",
        "Nana called Fran Joe's sister, a cousin on the Mariotti side. No last name was given. Living: name only.",
    )
    living(
        "jesse",
        "Jesse",
        [],
        [],
        [],
        [],
        ["src-bwn-ep2-nana", "src-bwn-ep5-nana"],
        "family-story",
        "Named on the podcast. Living: name only. No parent is stated in the notes used here.",
    )

    # stories
    add_story(
        id="story-lucia-cherry-disowned",
        title="Lucia Cherry disowned for marrying a poor man",
        people=["lucia-cherry", "della-costanza-husband", "maria-della-costanza", "gloria-borgese"],
        sources=["src-nana-call-2026-12-05", "src-bwn-ep1-nana"],
        confidence="family-story",
        body="Nana said Lucia was born into a wealthy family, was educated, and was disowned because she married a poor man. Nana assumed, and said she did not know for sure, that he worked on the estate. Lucia then worked as a governess. Quote from the December 5 call: \"And then she was disowned by the family because she married a poor man.\"",
    )
    add_story(
        id="story-mariotti-estate-and-crossings",
        title="The Mariotti estate and the three crossings",
        people=["enrico-mariotti-1878", "maria-della-costanza", "guido-mariotti-1904", "elisa-mariotti-1907", "gloria-borgese"],
        sources=["src-nana-call-2026-12-05", "src-bwn-ep1-nana"],
        confidence="family-story",
        body="Nana said Enrico would have inherited the family land and did not, because he wanted to emigrate. His parents left the estate to his sister, who married the son of the adjoining land. Enrico came to the United States alone, later took his oldest son, and later brought the rest of the family. Nana said he made up with his parents before the final departure.",
    )
    add_story(
        id="story-verdi-1922-sailing",
        title="The 1922 Giuseppe Verdi sailing",
        people=["elisa-mariotti-1907", "maria-della-costanza", "lucia-cherry", "enrico-mariotti-1878"],
        sources=["src-nana-call-2026-12-05", "src-1922-verdi-mariotti", "src-1942-elisa-naturalization"],
        confidence="confirmed",
        body="Nana read from a passenger manifest that the boat departed Genoa on August 25, 1922, SS Giuseppe Verdi. The FamilySearch arrival list is September 8, 1922. Elisa's naturalization petition also gives that arrival. Nana's guess that they arrived two or three days later does not fit the record. Both the sailing date and the arrival date stay.",
    )
    add_story(
        id="story-giovanni-called-john",
        title="How Giovanni Saracco became John",
        people=["giovanni-saracco-1903", "gloria-borgese"],
        sources=["src-nana-call-2026-12-05"],
        confidence="family-story",
        body="Nana said that when her father came to this country he was always known as John, and she assumed Ellis Island wrote John from Johnny. That explanation is her assumption, not a record.",
    )
    add_story(
        id="story-castelnuovo-italy-stay",
        title="The family stay in Castelnuovo Belbo",
        people=["gloria-borgese", "elisa-mariotti-1907", "giovanni-saracco-1903", "angelo-saracco", "palmerina-soave"],
        sources=["src-bwn-ep1-nana", "src-nana-call-2026-12-05"],
        confidence="family-story",
        body="Nana said the family spent most of a year in Castelnuovo Belbo during the Depression years, and that Angelo died during that stay. Elisa refused to dress her in black for the funeral, and Nana said the rift never really warmed. The calendar year was not given. [Italy stay](https://youtu.be/DiidqfQx7TU?t=2535).",
    )
    add_story(
        id="story-joan-naming",
        title="How Joan got her name",
        people=["joan-ripple", "gloria-borgese", "thomas-borgese-1929", "josephine-farinella-1904", "joanne-farinella-side"],
        sources=["src-bwn-ep5-nana"],
        confidence="family-story",
        body="Nana said Tom's family followed the southern Italian naming order. Josephine offered to give up the tradition if the baby were named after a child named Joanne who had died young. The compromise name was Joan. [Naming tradition](https://youtu.be/-fDU4qgpLS4?t=2393). [Joan](https://youtu.be/-fDU4qgpLS4?t=2489).",
    )
    add_story(
        id="story-paul-birthday-conflict",
        title="Paul Borgese's birthday: records and family memory",
        people=["paul-borgese-1895", "gloria-borgese", "thomas-borgese-1929"],
        sources=["src-1942-draft-paul-borgese", "src-1938-paul-borgese-naturalization", "src-ssdi-paul-borgese", "src-bwn-holiday-nana", "src-dad-ancestry-tree"],
        confidence="confirmed",
        body="Records say December 15, 1895: the 1942 draft card, the 1938 naturalization petition, and the Social Security Death Index. The Holiday Special says [December 18th was Grandpa's birthday](https://youtu.be/YDgsYOMEG3g?t=494). Dad's Ancestry tree also says December 18. Both dates stay. The podcast line is a family story, not a record.",
    )
    add_story(
        id="story-elisa-1965-blackout",
        title="Elisa in the November 1965 blackout",
        people=["elisa-mariotti-1907", "gloria-borgese"],
        sources=["src-2010-elisa-saracco-obit", "src-bwn-ep5-nana"],
        confidence="confirmed",
        body="Elisa's 2010 obituary says she was stranded five hours in a subway during the November 1965 blackout, pulled out through a manhole, and hitchhiked home. Nana told the same story on camera: [blackout](https://youtu.be/-fDU4qgpLS4?t=343).",
    )
    add_story(
        id="story-rosalia-godparents",
        title="Rosalia Ocello and her godparents",
        people=["rosalia-ocello", "borgese-ocello", "giuseppe-ocello", "mimmo-tubiolo", "paul-borgese-1895", "thomas-borgese-1929", "gloria-borgese"],
        sources=["src-nana-call-2026-12-05", "src-nana-chat-2026-12-05", "src-bwn-ep5-nana"],
        confidence="family-story",
        body="Nana said Rosalía's mother was Paul Borgese's niece, that the parents lived with Paul and Josephine, and that Tom and Nana were Rosalía's godparents. Later Rosalía and her husband came for a honeymoon. On episode 5 Nana also said Rosalía's mother called from Italy after 9/11: [honeymoon and the call](https://youtu.be/-fDU4qgpLS4?t=1302).",
    )
    add_story(
        id="story-north-and-south",
        title="Northern Italy and Sicily in one family",
        people=["gloria-borgese", "thomas-borgese-1929", "giovanni-saracco-1903", "elisa-mariotti-1907", "paul-borgese-1895", "josephine-farinella-1904"],
        sources=["src-nana-call-2026-12-05", "src-bwn-holiday-nana"],
        confidence="family-story",
        body="Nana said her husband's side was Sicilian, mother and father both, and her own side was all northern Italy. She said her father was near France and her mother was not far from Florence. The Holiday Special repeats the north and south difference: [languages were different](https://youtu.be/YDgsYOMEG3g?t=887).",
    )
    add_story(
        id="story-giovanni-cook-and-dancer",
        title="Giovanni Saracco as cook, dancer, and waiter",
        people=["giovanni-saracco-1903", "gloria-borgese"],
        sources=["src-bwn-ep1-nana", "src-bwn-ep5-nana", "src-bwn-live-nana", "src-bwn-holiday-nana"],
        confidence="family-story",
        body="Nana said her father worked as a waiter and at Leon and Eddie's, loved to cook, and taught her to dance. The first dance was a polka: [taught me to dance](https://youtu.be/7n_GKS4Ty1Y?t=2834). After the nightclub he had restaurants, hotels, and catering: [restaurants and hotels](https://youtu.be/YDgsYOMEG3g?t=635).",
    )
    add_story(
        id="story-epiphany-gifts",
        title="Christmas tree kept until Epiphany",
        people=["gloria-borgese", "elisa-mariotti-1907"],
        sources=["src-bwn-holiday-nana"],
        confidence="family-story",
        body="Nana said the tree stayed up until January 6, Epiphany, and that when her mother was a little girl presents were given on January 6, not Christmas Day. [Epiphany](https://youtu.be/YDgsYOMEG3g?t=544).",
    )
    add_story(
        id="story-tom-promotion-fight",
        title="Thomas Borgese and the promotion fight",
        people=["thomas-borgese-1929", "gloria-borgese"],
        sources=["src-bwn-ep4-nana", "src-2005-thomas-borgese-obit"],
        confidence="family-story",
        body="Nana said Tom was held back from full professor, later became full professor, and that a suit against the City University was heard by Judge Constance Baker Motley and won. The obituary confirms his Lehman College career. The lawsuit detail is a family story until a court record is attached. [Lawsuit](https://youtu.be/S3F1B7vPMyY?t=2220).",
    )
    add_story(
        id="story-woods-hole-1958",
        title="Woods Hole in 1958",
        people=["thomas-borgese-1929", "gloria-borgese", "elisa-mariotti-1907", "giovanni-saracco-1903"],
        sources=["src-bwn-ep3-nana", "src-1958-thomas-gloria-marriage-index", "src-mbl-thomas-borgese", "src-2005-thomas-borgese-obit"],
        confidence="likely",
        body="Nana said she came to Woods Hole as a bride in 1958: [married one week](https://youtu.be/pR397qOv3m0?t=36). The 1958 Queens marriage-license index is likely the same marriage. Tom's Marine Biological Laboratory page and the 2005 obituary confirm his later work there. Her parents visited that summer: [weekend visit](https://youtu.be/pR397qOv3m0?t=284).",
    )
    add_story(
        id="story-saracco-sisters-order",
        title="Birth order of Giovanni Saracco's sisters",
        people=["giovanni-saracco-1903", "saracco-sister-oldest", "pasqualina-saracco", "dina-saracco", "gloria-borgese"],
        sources=["src-nana-call-2026-12-05", "src-bwn-ep1-nana"],
        confidence="family-story",
        body="On December 5, 2026, Nana said the three sisters were two older and one younger than Giovanni. In the 2024 video she said one older sister and two younger. Same five children otherwise. Both versions stay.",
    )
    add_story(
        id="story-cemetery-soave-not-saracco",
        title="Castelnuovo Belbo cemetery: Soave stones, no Saracco",
        people=["gio-borgese", "palmerina-soave", "angelo-saracco", "giovanni-saracco-1903", "gloria-borgese"],
        sources=["src-gio-castelnuovo-graves", "src-nana-call-2026-12-05"],
        confidence="likely",
        body="Gio's cemetery photographs show many Soave stones and no Saracco stone. Nana had remembered that Gio found the cemetery full of a name she pronounced like Solave, and not one Saracco. No stone is treated as confirmed family.",
    )

    # photos already in the repo
    photo_rows = [
        ("img-draft", "assets/records/paul-borgese-1942-draft-card.jpg", ["paul-borgese-1895"], ["src-1942-draft-paul-borgese"], "1942", "World War II draft registration card for Paul Borgese, 1942.", "confirmed"),
        ("img-petition", "assets/records/paul-borgese-1938-naturalization-petition.jpg", ["paul-borgese-1895", "josephine-farinella-1904", "thomas-borgese-1929"], ["src-1938-paul-borgese-naturalization"], "1938", "1938 naturalization petition of Paul Borgese.", "confirmed"),
        ("img-transcript", "assets/records/paul-borgese-1938-petition-transcript.jpg", ["paul-borgese-1895"], ["src-1938-paul-borgese-naturalization"], "1938", "Machine transcript of the 1938 petition. It misreads some words.", "likely"),
        ("img-misilmeri-1884", "assets/records/misilmeri-1884-births-index-borgese.jpg", ["tommaso-borgese-misilmeri"], ["src-misilmeri-birth-indexes"], "about 1884", "Misilmeri birth index, about 1884. A search page, not a family birth act.", "confirmed"),
        ("img-misilmeri-1892", "assets/records/misilmeri-1892-births-index-borgese.jpg", ["tommaso-borgese-misilmeri"], ["src-misilmeri-birth-indexes"], "1892", "Misilmeri birth index, 1892. Tommaso is not among the fathers listed.", "confirmed"),
        ("img-act-top", "assets/records/birth-act/act-top.jpg", ["giovanni-saracco-1903", "angelo-saracco", "palmerina-soave", "francesco-saracco"], ["src-1903-giovanni-saracco-birth"], "1903-06-04", "Top half of Giovanni Saracco's 1903 birth act.", "confirmed"),
        ("img-act-bottom", "assets/records/birth-act/act-bottom.jpg", ["giovanni-saracco-1903", "angelo-saracco"], ["src-1903-giovanni-saracco-birth"], "1903-06-07", "Bottom half of the 1903 birth act, with signatures.", "confirmed"),
        ("img-act-extract", "assets/records/birth-act/extract.jpg", ["giovanni-saracco-1903", "angelo-saracco", "palmerina-soave"], ["src-1903-giovanni-saracco-birth"], "1903-06-04", "Multilingual birth extract for Giovanni Saracco.", "confirmed"),
        ("img-act-full", "assets/records/birth-act/full-act.jpg", ["giovanni-saracco-1903", "angelo-saracco", "palmerina-soave"], ["src-1903-giovanni-saracco-birth"], "1903-06-04", "Certified photocopy of the full 1903 birth act.", "confirmed"),
        ("img-obit-tom-1", "assets/records/obits/borgese_1005_p2_part1-column.jpg", ["thomas-borgese-1929"], ["src-2005-thomas-borgese-obit"], "2005-06-10", "Thomas A. Borgese obituary, part 1. Towns after living relatives' names were blacked out.", "confirmed"),
        ("img-obit-tom-2", "assets/records/obits/borgese_1005_p2_part2-column.jpg", ["thomas-borgese-1929"], ["src-2005-thomas-borgese-obit"], "2005-06-10", "Thomas A. Borgese obituary, part 2.", "confirmed"),
        ("img-obit-tom-3", "assets/records/obits/borgese_1005_p2_part3-column.jpg", ["thomas-borgese-1929"], ["src-2005-thomas-borgese-obit"], "2005-06-10", "Thomas A. Borgese obituary, part 3.", "confirmed"),
        ("img-obit-tom-4", "assets/records/obits/borgese_1005_p2_part4-column.jpg", ["thomas-borgese-1929"], ["src-2005-thomas-borgese-obit"], "2005-06-10", "Thomas A. Borgese obituary, part 4.", "confirmed"),
        ("img-obit-elisa-1", "assets/records/obits/saracco_20100831_p2_part1-column.jpg", ["elisa-mariotti-1907"], ["src-2010-elisa-saracco-obit"], "2010-08-31", "Elisa Saracco obituary, part 1. Towns after living relatives' names were blacked out.", "confirmed"),
        ("img-obit-elisa-2", "assets/records/obits/saracco_20100831_p2_part2-column.jpg", ["elisa-mariotti-1907"], ["src-2010-elisa-saracco-obit"], "2010-08-31", "Elisa Saracco obituary, part 2.", "confirmed"),
        ("img-obit-elisa-3", "assets/records/obits/saracco_20100831_p2_part3-column.jpg", ["elisa-mariotti-1907"], ["src-2010-elisa-saracco-obit"], "2010-08-31", "Elisa Saracco obituary, part 3.", "confirmed"),
        ("img-obit-elisa-4", "assets/records/obits/saracco_20100831_p2_part4-column.jpg", ["elisa-mariotti-1907"], ["src-2010-elisa-saracco-obit"], "2010-08-31", "Elisa Saracco obituary, part 4.", "confirmed"),
        ("img-verdi-ship", "assets/photos/ships/giuseppe-verdi.jpg", ["elisa-mariotti-1907", "maria-della-costanza"], ["src-1922-verdi-mariotti"], "1922", "Steamship Giuseppe Verdi, the ship named on the 1922 arrival.", "likely"),
        ("img-roma-ship", "assets/photos/ships/roma.jpg", ["giovanni-saracco-1903"], ["src-dad-ancestry-tree"], "1927", "Steamship Roma. Dad's Ancestry tree cites a 1927 arrival on this ship; the citation is likely, not a record we opened.", "likely"),
        ("img-savoia-ship", "assets/photos/ships/conte-di-savoia.jpg", ["elisa-mariotti-1907"], ["src-1934-elisa-return-trips"], "1934", "Steamship Conte di Savoia, named on a 1934 return-trip index.", "likely"),
        ("img-pesaro", "assets/photos/places/pesaro-panorama.jpg", ["elisa-mariotti-1907", "maria-della-costanza"], ["src-1942-elisa-naturalization"], "undated", "Pesaro panorama. Place photograph, not a family portrait.", "likely"),
        ("img-cattolica", "assets/photos/places/cattolica-beach.jpg", ["maria-della-costanza", "lucia-cherry"], ["src-nana-call-2026-12-05"], "undated", "Cattolica beach. Nana thinks the Cherry family came from Cattolica. No record names Cattolica for Elisa's birth.", "family-story"),
        ("img-castelnuovo-hall", "assets/photos/places/castelnuovo-belbo-town-hall.jpg", ["giovanni-saracco-1903", "angelo-saracco"], ["src-1903-giovanni-saracco-birth"], "undated", "Castelnuovo Belbo town hall, where the 1903 birth was registered.", "likely"),
        ("img-grave-7225", "assets/photos/graves/img_7225.restored.jpg", ["palmerina-soave"], ["src-gio-castelnuovo-graves"], "2026-12", "Cemetery photo 7225. A Soave Palmina stone, not Palmarina.", "likely"),
        ("img-grave-7239", "assets/photos/graves/img_7239.restored.jpg", ["palmerina-soave"], ["src-gio-castelnuovo-graves"], "2026-12", "Cemetery photo 7239, Soave Carlo. Possible Soave-side lead only.", "likely"),
        ("img-grave-7253", "assets/photos/graves/img_7253.restored.jpg", ["giovanni-saracco-1903"], ["src-gio-castelnuovo-graves"], "2026-12", "Cemetery photo 7253, a later Giovanni Soave, not Nana's father.", "likely"),
    ]
    for pid, file, people, sources, date_approx, caption, confidence in photo_rows:
        add_photo(
            id=pid,
            file=file,
            people=people,
            sources=sources,
            date_approx=date_approx,
            caption=caption,
            confidence=confidence,
            body=caption,
        )


def emit():
    PEOPLE.clear()
    SOURCES.clear()
    STORIES.clear()
    PHOTOS.clear()
    migrate()

    people_dir = DATA / "people"
    sources_dir = DATA / "sources"
    stories_dir = DATA / "stories"
    photos_dir = DATA / "photos"
    for folder in (people_dir, sources_dir, stories_dir, photos_dir):
        folder.mkdir(parents=True, exist_ok=True)

    for item in PEOPLE:
        body = item.pop("body")
        write_md(people_dir / f"{item['id']}.md", item, body)
    for item in SOURCES:
        body = item.pop("body")
        write_md(sources_dir / f"{item['id']}.md", item, body)
    for item in STORIES:
        body = item.pop("body")
        write_md(stories_dir / f"{item['id']}.md", item, body)
    for item in PHOTOS:
        body = item.pop("body")
        write_md(photos_dir / f"{item['id']}.md", item, body)

    print(f"wrote {len(list(people_dir.glob('*.md')))} people")
    print(f"wrote {len(list(sources_dir.glob('*.md')))} sources")
    print(f"wrote {len(list(stories_dir.glob('*.md')))} stories")
    print(f"wrote {len([p for p in photos_dir.glob('*.md') if p.name != 'README.md'])} photos")


if __name__ == "__main__":
    emit()

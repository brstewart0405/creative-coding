# Run once in this folder after putting the two Project Gutenberg Australia
# files here as raw_forget.txt and raw_remembered.txt. It cuts off the licence
# text so the book is built only from the novels themselves.
def trim(src, dst, start, end="THE END"):
    t = open(src, encoding="utf-8", errors="ignore").read()
    t = t[t.index(start):t.rindex(end)]
    open(dst, "w", encoding="utf-8").write(t)
trim("raw_forget.txt", "ForgetMeNot.txt", "PROLOGUE")
trim("raw_remembered.txt", "SoWellRemembered.txt", "PART ONE")

# Public-language parity

Finnish HTML is the canonical source for the public site. English full-layout
pages are generated from the same HTML, images, figures, links and components.
The JSON translation dictionaries contain the reviewed translations keyed by
the exact source segments. The generator stops if a source segment has changed
or is missing; the build checks that the generated HTML is current.

Run `python3 scripts/localize-public.py --extract PATH` to list segments,
update the corresponding dictionary, then run
`python3 scripts/localize-public.py` and `npm run build`.

## Coverage

Full layout and content: home page, regional overview, three regional
backgrounds, three concept landing pages, all 12 JÄRVI 2050 and all 12 KAAKKO 2050 and all 12 POHJOINEN 2050 concept sections
(44 of 48 canonical page pairs), plus two supplementary JÄRVI 2050 housing pages.
The three project summaries and the overall
flagship overview still use clearly marked English editorial briefings.
Source documents without English counterparts are labelled FI. The signed-in
workspace, editor, calculator panels and other role-dependent controls are
outside the completed translation scope.

Do not remove the briefing notices until the canonical pages have full
reviewed translations.

"""Reliable Plant Disease Knowledge Base & Class Label Parser.

Covers all 15 active trained PlantVillage classes cleanly (Pepper bell, Potato, Tomato)
plus broader 38-class reference diseases. Treatment recommendations strictly emphasize
evidence-based Integrated Pest Management (IPM), cultural practices, and organic-safe
care — avoiding unsupported synthetic pesticide dosages or unverified chemical prescriptions.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Tuple


# Key -> structured clinical profile
DISEASE_PROFILES: Dict[str, Dict[str, Any]] = {
    "bacterial_spot": {
        "name": "Bacterial Spot",
        "scientific_name": "Xanthomonas spp.",
        "category": "Bacterial",
        "default_severity": "Moderate to High",
        "spread_rate": "High",
        "contagious": True,
        "description": "A common bacterial infection affecting peppers and tomatoes that produces small water-soaked leaf lesions which turn dark brown to black, leading to defoliation and blemished fruit.",
        "symptoms": [
            "Small, irregular water-soaked spots on leaves that darken to brown or black",
            "Thin yellow halos surrounding older lesions",
            "Spots merging into dry patches causing leaf yellowing and drop",
            "Raised, dark, scabby spots on fruit surfaces in advanced cases",
        ],
        "causes": [
            "Xanthomonas bacterial species entering through leaf pores or small wounds",
            "Warm, humid weather with frequent rain splash or overhead irrigation",
            "Contaminated seeds, transplants, or uncleaned gardening tools",
            "Working among wet plants, which spreads bacteria rapidly from leaf to leaf",
        ],
        "prevention": [
            "Start with certified disease-free seeds and healthy transplants",
            "Rotate solanaceous crops (tomato, pepper, potato) out of the same soil for 2–3 years",
            "Water at the soil base with drip irrigation rather than overhead watering",
            "Space plants generously to speed leaf drying and increase airflow",
            "Sanitize pruning shears and stakes between plants",
        ],
        "treatment": [
            "Remove and dispose of heavily infected leaves immediately (do not compost)",
            "Avoid touching or pruning foliage while leaves are wet",
            "Use protective mulching around the base to reduce rain-splash soil transfer",
            "For severe commercial outbreaks, consult your local agricultural extension service for region-approved bactericide/copper stewardship guidance",
        ],
        "care": [
            "Maintain steady base watering during dry periods to avoid plant stress",
            "Monitor nearby tomato and pepper plants every 2–3 days for spreading spots",
            "Support plant vigor with balanced nutrition; avoid excessive nitrogen",
            "Remove all crop debris thoroughly at the end of the growing season",
        ],
    },
    "early_blight": {
        "name": "Early Blight",
        "scientific_name": "Alternaria solani",
        "category": "Fungal",
        "default_severity": "Moderate",
        "spread_rate": "Moderate",
        "contagious": True,
        "description": "A widespread fungal disease of tomato and potato recognized by dark brown concentric-ring spots ('target spots') starting on older lower leaves.",
        "symptoms": [
            "Circular dark-brown spots with concentric rings resembling a bullseye or target",
            "Yellowing tissue expanding around lesions",
            "Disease progression upward from older lower leaves to upper foliage",
            "Premature leaf drop exposing fruits to sunscald",
        ],
        "causes": [
            "Alternaria solani fungus overwintering in infected crop debris and soil",
            "Warm temperatures (24–29 °C) paired with alternating wet and dry periods",
            "Heavy morning dew, humid canopies, and overhead irrigation",
            "Weakened or nutrient-stressed plants lacking adequate vigor",
        ],
        "prevention": [
            "Practice a 2–3 year crop rotation away from tomatoes, potatoes, and eggplants",
            "Stake, cage, or prune plants to keep lower leaves off the soil",
            "Apply organic straw or wood-chip mulch to block soil spores splashing upward",
            "Choose resistant or tolerant varieties when available",
            "Water early in the morning directly at the root zone",
        ],
        "treatment": [
            "Prune off affected lower leaves as soon as spots appear and discard away from the garden",
            "Improve airflow around the canopy to shorten leaf wetness duration",
            "Maintain consistent soil moisture and balanced potassium/calcium nutrition",
            "For widespread field pressure, check with a local agricultural advisor for registered protectant programs suitable for your crop and region",
        ],
        "care": [
            "Inspect older leaves weekly from mid-season onward",
            "Keep garden beds weed-free to reduce humidity and alternate hosts",
            "Disinfect tools with rubbing alcohol or soap water after pruning infected leaves",
            "Clear and destroy leftover stems and foliage after harvest",
        ],
    },
    "late_blight": {
        "name": "Late Blight",
        "scientific_name": "Phytophthora infestans",
        "category": "Oomycete",
        "default_severity": "Severe / Critical",
        "spread_rate": "Critical",
        "contagious": True,
        "description": "A fast-moving, destructive water-mold (oomycete) disease capable of devastating potato and tomato crops within days during cool, wet weather.",
        "symptoms": [
            "Large, irregular water-soaked pale green to dark grey-brown blotches on leaves",
            "White, downy fungal-like growth visible on the underside of lesions in high humidity",
            "Dark brown-to-black lesions spreading rapidly to stems and petioles",
            "Firm brown rot developing on potato tubers or green tomato fruit",
        ],
        "causes": [
            "Phytophthora infestans spores carried long distances by wind and rain",
            "Cool, wet, misty conditions (15–22 °C) with prolonged leaf wetness",
            "Infected seed potatoes, volunteer plants, or nearby infected crops",
        ],
        "prevention": [
            "Plant certified disease-free seed potatoes and healthy transplants",
            "Select late-blight-resistant cultivars whenever possible",
            "Eliminate volunteer potato/tomato plants and cull piles before planting",
            "Ensure wide plant spacing and strictly avoid overhead watering late in the day",
            "Track local blight forecast alerts during cool, rainy weeks",
        ],
        "treatment": [
            "Act immediately: remove and seal heavily infected plants in bags to stop airborne spore spread",
            "Do not compost infected stems, leaves, or tubers",
            "Harvest mature healthy potatoes cautiously and allow skins to dry well before storage",
            "Because Late Blight spreads rapidly across farms, promptly alert and consult a local agricultural extension specialist for approved regional management",
        ],
        "care": [
            "Inspect foliage daily whenever cool, humid, or rainy weather persists",
            "Avoid moving through wet fields to limit spore transfer on clothing or hands",
            "Keep soil hilled well over potato tubers to shield them from washing spores",
            "Monitor stored tubers closely and discard any showing soft or brown rot",
        ],
    },
    "leaf_mold": {
        "name": "Leaf Mold",
        "scientific_name": "Passalora fulva",
        "category": "Fungal",
        "default_severity": "Moderate",
        "spread_rate": "Moderate to High",
        "contagious": True,
        "description": "A fungal disease especially common on tomatoes in humid greenhouses or high tunnels, forming pale yellow upper spots and velvety olive-grey growth underneath.",
        "symptoms": [
            "Pale greenish-yellow patches appearing on upper leaf surfaces",
            "Velvety olive-green to grey-brown mold on the exact underside of yellow spots",
            "Leaves eventually curling, drying, and dying prematurely",
            "Reduced fruit set and lower yield in severe humidity",
        ],
        "causes": [
            "Passalora fulva fungal spores surviving on greenhouse structures and plant debris",
            "Sustained relative humidity above 85% with poor air movement",
            "Dense foliage canopies trapping warm moisture",
        ],
        "prevention": [
            "Ventilate greenhouses, tunnels, and dense garden rows continuously",
            "Keep humidity below 80% using fans or spacing and avoid evening watering",
            "Use drip irrigation so foliage stays completely dry",
            "Grow leaf-mold-resistant tomato cultivars",
        ],
        "treatment": [
            "Remove infected lower leaves carefully to minimize airborne spore clouds",
            "Prune excess suckers and increase spacing between plants",
            "Improve night-time air circulation to prevent condensation on leaves",
            "Consult local horticultural extension resources if greenhouse pressure persists across cycles",
        ],
        "care": [
            "Check the undersides of middle and lower leaves weekly",
            "Sanitize trellises, benches, and greenhouse walls between growing seasons",
            "Avoid wetting leaves when applying foliar feeds or irrigation",
            "Remove all plant residues promptly after final harvest",
        ],
    },
    "septoria_leaf_spot": {
        "name": "Septoria Leaf Spot",
        "scientific_name": "Septoria lycopersici",
        "category": "Fungal",
        "default_severity": "Moderate",
        "spread_rate": "High",
        "contagious": True,
        "description": "A very common fungal leaf disease of tomatoes producing numerous small circular spots with grey/tan centers and dark borders, mainly attacking lower foliage first.",
        "symptoms": [
            "Numerous small circular spots (2–5 mm) with dark brown edges and pale grey centers",
            "Tiny black dot-like fruiting bodies (pycnidia) visible inside older spots",
            "Surrounding leaf tissue turning yellow, then brown and brittle",
            "Severe upward defoliation that leaves fruit exposed to heat and sunscald",
        ],
        "causes": [
            "Septoria lycopersici spores splashing upward from infested soil or debris",
            "Prolonged wet foliage during warm, rainy weather (20–25 °C)",
            "Overhead sprinklers and closely crowded plants",
        ],
        "prevention": [
            "Rotate tomatoes away from previous beds for at least 2–3 years",
            "Mulch soil thoroughly right after transplanting to block splash-borne spores",
            "Stake plants and prune lower branches that touch the soil",
            "Water strictly at the root zone in the morning",
        ],
        "treatment": [
            "Snip off and bag spotted lower leaves promptly before spores spread upward",
            "Do not work around plants while foliage is damp with dew or rain",
            "Maintain strong airflow around remaining healthy upper leaves",
            "Seek local agricultural extension guidance if disease threatens more than 25% of the canopy",
        ],
        "care": [
            "Remove nightshade weeds (like horsenettle) that can harbor the fungus",
            "Monitor lower leaves carefully after every warm rain event",
            "Wash hands and tools after removing diseased tissue",
            "Clear all leaf litter from the bed after the season ends",
        ],
    },
    "spider_mites": {
        "name": "Two-Spotted Spider Mite",
        "scientific_name": "Tetranychus urticae",
        "category": "Pest",
        "default_severity": "Moderate",
        "spread_rate": "High",
        "contagious": True,
        "description": "Sap-sucking arachnid pests that thrive in hot, dry, dusty weather, causing pale yellow stippling, bronzed foliage, and delicate silk webbing under leaves.",
        "symptoms": [
            "Fine yellow or white pinpoint stippling across upper leaf surfaces",
            "Tiny moving dots and delicate fine webbing on the underside of leaves",
            "Leaves turning dull bronze, silvery, papery, and dry",
            "Weakened plant vigor and dropped blossoms under heavy infestation",
        ],
        "causes": [
            "Hot, dry, dusty growing conditions favorable to rapid mite reproduction",
            "Drought stress reducing natural leaf resilience",
            "Loss of beneficial predatory insects due to broad-spectrum sprays",
        ],
        "prevention": [
            "Keep plants evenly watered to prevent heat and drought stress",
            "Reduce dust near garden rows with mulch and gentle misting",
            "Encourage beneficial predators such as ladybugs, lacewings, and predatory mites",
            "Quarantine and inspect new transplants before placing them near established crops",
        ],
        "treatment": [
            "Rinse leaf undersides with a firm stream of plain water every few days to dislodge mites and webbing",
            "Remove and discard the most heavily webbed leaves",
            "Consider gentle physical/organic options like horticultural soap or cold-pressed neem oil only according to label directions and avoiding hot midday sun",
            "Preserve natural predators by avoiding harsh broad-spectrum insecticides",
        ],
        "care": [
            "Inspect leaf undersides weekly using a magnifying glass during hot spells",
            "Maintain mulched, cool root zones to minimize heat stress",
            "Separate infested potted plants from healthy ones immediately",
            "Monitor recovery by checking new leaf growth for fresh stippling",
        ],
    },
    "target_spot": {
        "name": "Target Spot",
        "scientific_name": "Corynespora cassiicola",
        "category": "Fungal",
        "default_severity": "Moderate",
        "spread_rate": "Moderate",
        "contagious": True,
        "description": "A fungal foliar disease producing brown necrotic spots with concentric ring patterns that can expand rapidly under warm, humid conditions.",
        "symptoms": [
            "Small pinhead-sized water-soaked specks expanding into light-to-dark brown circular lesions",
            "Concentric target-like rings often visible inside mature spots",
            "Yellowing halos leading to leaf blighting and premature drop",
            "Occasional dark sunken spots on ripening fruits",
        ],
        "causes": [
            "Corynespora cassiicola spores thriving in warm, humid microclimates",
            "Prolonged leaf wetness and high canopy humidity",
            "Infected plant residue remaining in soil or nearby weeds",
        ],
        "prevention": [
            "Provide wide plant spacing and prune lower leaves for steady airflow",
            "Rotate crops with non-host species such as grains or legumes",
            "Use drip irrigation and water early in the day",
            "Remove weeds and clean up fallen leaf litter regularly",
        ],
        "treatment": [
            "Prune and destroy infected leaves early to lower spore load",
            "Reduce canopy humidity by thinning dense inner foliage",
            "Keep fruits dry and off bare soil using stakes or mulch",
            "Consult local extension professionals for approved disease-management options in high-risk humid regions",
        ],
        "care": [
            "Monitor middle and lower canopy leaves closely during warm rainy weeks",
            "Apply balanced fertilization to keep leaves sturdy without excessive lushness",
            "Sanitize pruning blades and harvest containers routinely",
            "Remove leftover plant material after harvest",
        ],
    },
    "yellow_leaf_curl": {
        "name": "Yellow Leaf Curl Virus",
        "scientific_name": "Tomato yellow leaf curl virus (TYLCV)",
        "category": "Viral",
        "default_severity": "Severe",
        "spread_rate": "High",
        "contagious": True,
        "description": "A damaging viral disease transmitted primarily by whiteflies. Infected plants show upward leaf curling, yellowing margins, severe stunting, and poor fruit production. There is no cure once infected.",
        "symptoms": [
            "Marked upward curling and cupping of young leaves",
            "Yellowing along leaf margins and between veins",
            "Severely stunted, bushy plant growth with shortened shoots",
            "Flower drop and dramatic reduction in fruit size and yield",
        ],
        "causes": [
            "Begomovirus transmitted persistently by sweetpotato/silverleaf whiteflies (Bemisia tabaci)",
            "Warm weather supporting rapid whitefly population growth",
            "Infected transplants or nearby weed/crop reservoirs",
        ],
        "prevention": [
            "Plant TYLCV-resistant tomato varieties whenever available",
            "Use fine insect-exclusion netting around seedlings and young greenhouse crops",
            "Monitor whitefly pressure early with yellow sticky traps",
            "Remove susceptible weeds around field borders",
            "Avoid planting new tomatoes directly beside older infected stands",
        ],
        "treatment": [
            "There is no chemical cure for viral infections inside a plant",
            "Promptly pull and bag visibly stunted, infected plants so whiteflies cannot spread the virus further",
            "Focus care on managing whitefly vectors around remaining healthy plants using physical barriers and approved IPM practices",
            "Protect young healthy seedlings with reflective mulches and fine netting",
        ],
        "care": [
            "Inspect shoot tips and leaf undersides weekly for whitefly adults",
            "Keep borders free of volunteer tomatoes and alternate weed hosts",
            "Provide optimal watering and nutrition to healthy neighboring plants",
            "Observe a brief crop-free break between seasons in high-pressure areas",
        ],
    },
    "mosaic_virus": {
        "name": "Tomato Mosaic Virus",
        "scientific_name": "Tomato mosaic virus (ToMV)",
        "category": "Viral",
        "default_severity": "Severe",
        "spread_rate": "High",
        "contagious": True,
        "description": "A highly stable and contagious viral disease causing mottled light-and-dark green leaf patterns, distortion, and stunted growth. There is no cure once a plant is infected.",
        "symptoms": [
            "Mottled light-green and dark-green mosaic patterning on leaves",
            "Narrowed, crinkled, curled, or fern-like deformed leaflets",
            "Stunted plant growth and reduced fruit quantity",
            "Uneven ripening or faint brownish internal streaking on fruit",
        ],
        "causes": [
            "Mechanical contact via contaminated hands, clothing, pruning tools, and stakes",
            "Infected seeds or soil-borne plant debris (the virus persists for months)",
            "Sap transfer when handling infected and healthy plants back-to-back",
        ],
        "prevention": [
            "Choose virus-resistant cultivars and certified clean seed",
            "Wash hands thoroughly with soap and water before handling plants",
            "Disinfect knives, shears, and stakes frequently between plants",
            "Avoid tobacco handling near plants (related tobamoviruses spread easily)",
        ],
        "treatment": [
            "Viral infections cannot be cured with fungicides or sprays",
            "Carefully uproot and dispose of confirmed infected plants (do not compost)",
            "Immediately wash hands and sanitize tools after touching suspected plants",
            "Replace contaminated potting soil and clean trays before replanting",
        ],
        "care": [
            "Handle healthy plants first and suspected plants last during daily chores",
            "Rotate crops out of infested soil whenever possible",
            "Keep growing areas clean of dead roots and plant debris",
            "Watch neighboring plants closely for emerging mottled new leaves",
        ],
    },
    "scab": {
        "name": "Apple Scab",
        "scientific_name": "Venturia inaequalis",
        "category": "Fungal",
        "default_severity": "Moderate",
        "spread_rate": "Moderate",
        "contagious": True,
        "description": "Fungal disease producing rough, olive-green to black scabby lesions on leaves and fruit during cool, wet spring weather.",
        "symptoms": ["Olive-green to black velvety spots on leaves", "Leaf curling and premature leaf drop", "Corked, cracked, deformed fruit"],
        "causes": ["Venturia fungus overwintering on fallen leaves", "Cool, wet spring weather with prolonged leaf wetness"],
        "prevention": ["Rake and remove fallen leaves in autumn", "Prune canopy for sunlight and airflow", "Choose scab-resistant varieties"],
        "treatment": ["Remove severely affected shoots and fallen debris", "Avoid wetting canopy with sprinklers", "Consult local orchard extension guidance for seasonal timing"],
        "care": ["Maintain balanced soil fertility", "Monitor new spring shoots after rain", "Keep understory grass mowed"],
    },
    "black_rot": {
        "name": "Black Rot",
        "scientific_name": "Botryosphaeria obtusa / Guignardia bidwellii",
        "category": "Fungal",
        "default_severity": "Moderate to High",
        "spread_rate": "Moderate",
        "contagious": True,
        "description": "Fungal disease causing brown circular leaf spots with dark edges and shriveled mummified fruit.",
        "symptoms": ["Circular brown leaf spots with dark purplish margins", "Shriveled, blackened mummified fruit", "Sunken dark cankers on woody stems"],
        "causes": ["Fungal spores persisting in mummified fruit and dead wood", "Warm, humid weather"],
        "prevention": ["Remove mummified fruit and prune dead wood", "Avoid overhead watering", "Promote good air circulation"],
        "treatment": ["Sanitize pruning cuts promptly", "Clear infected berries/fruits from soil surface", "Check regional extension guidelines for persistent orchard outbreaks"],
        "care": ["Inspect fruit clusters weekly", "Avoid bark wounds during maintenance", "Dispose of pruned material away from crops"],
    },
    "rust": {
        "name": "Rust",
        "scientific_name": "Puccinia / Gymnosporangium spp.",
        "category": "Fungal",
        "default_severity": "Moderate",
        "spread_rate": "High",
        "contagious": True,
        "description": "Fungal disease forming dusty orange or brown pustules on leaf surfaces.",
        "symptoms": ["Orange or rust-brown powdery pustules", "Yellow patches on upper leaf surface", "Premature yellowing and leaf drop"],
        "causes": ["Wind-borne fungal spores", "High humidity and moderate temperatures"],
        "prevention": ["Grow rust-resistant hybrids", "Rotate crops and improve airflow", "Remove nearby alternate host plants where feasible"],
        "treatment": ["Remove heavily rusted leaves early", "Avoid watering foliage in the evening", "Consult local agricultural extension advice if yields are threatened"],
        "care": ["Inspect undersides of leaves during humid periods", "Space plants properly", "Clear crop debris after harvest"],
    },
    "powdery_mildew": {
        "name": "Powdery Mildew",
        "scientific_name": "Erysiphales fungi",
        "category": "Fungal",
        "default_severity": "Mild to Moderate",
        "spread_rate": "High",
        "contagious": True,
        "description": "Fungal disease leaving a distinctive white, flour-like powdery coating on leaves and stems.",
        "symptoms": ["White powdery patches on upper leaf surfaces", "Curling, twisted, or yellowing leaves", "Stunted shoot and fruit development"],
        "causes": ["Powdery mildew fungi favoring warm days and cool humid nights", "Crowded, shaded canopies with poor airflow"],
        "prevention": ["Prune for generous airflow and sunlight", "Select resistant varieties", "Avoid excess nitrogen fertilization"],
        "treatment": ["Remove heavily coated leaves cleanly", "Improve air movement immediately", "Use gentle IPM approaches aligned with local extension recommendations"],
        "care": ["Water consistently at the soil base", "Monitor shaded interior leaves", "Clean fallen leaves after harvest"],
    },
    "leaf_blight": {
        "name": "Leaf Blight",
        "scientific_name": "Foliar fungal complex",
        "category": "Fungal",
        "default_severity": "Moderate",
        "spread_rate": "Moderate",
        "contagious": True,
        "description": "Fungal disease producing elongated grey-green or tan dead lesions across leaves.",
        "symptoms": ["Elongated grey-green or tan lesions", "Scorched, dry leaf areas", "Reduced photosynthesis and yield"],
        "causes": ["Fungal spores surviving in crop residue", "Warm, humid growing conditions"],
        "prevention": ["Rotate crops regularly", "Clear or bury infected residue", "Select tolerant hybrids"],
        "treatment": ["Remove severely blighted leaves early", "Maintain optimal spacing and dry foliage", "Seek local advisory advice for field-scale outbreaks"],
        "care": ["Water at base during morning hours", "Monitor canopy during humid spells", "Keep weeds down"],
    },
    "leaf_spot": {
        "name": "Leaf Spot",
        "scientific_name": "Cercospora / foliar fungi",
        "category": "Fungal",
        "default_severity": "Mild to Moderate",
        "spread_rate": "Moderate",
        "contagious": True,
        "description": "Fungal disease causing small rectangular or circular grey-brown leaf spots.",
        "symptoms": ["Grey or brown circular/rectangular lesions", "Spots merging into larger dead areas", "Early yellowing of lower leaves"],
        "causes": ["Fungal spores spread by rain splash and wind", "Prolonged leaf wetness"],
        "prevention": ["Rotate crops", "Remove fallen debris", "Water at soil level early in the day"],
        "treatment": ["Prune out lower spotted leaves", "Increase air circulation", "Check local agricultural resources for severe spread"],
        "care": ["Space crops adequately", "Use mulch under canopy", "Monitor new growth after rain"],
    },
    "leaf_scorch": {
        "name": "Leaf Scorch",
        "scientific_name": "Diplocarpon earlianum",
        "category": "Fungal",
        "default_severity": "Mild to Moderate",
        "spread_rate": "Moderate",
        "contagious": True,
        "description": "Fungal disease causing purple-red spots and browning, dried leaf edges.",
        "symptoms": ["Small dark purple-red leaf spots", "Brown, scorched, dry leaf margins", "Weakened plant vigor"],
        "causes": ["Fungal spores thriving in warm wet conditions", "Water stress or crowded beds"],
        "prevention": ["Maintain even watering", "Thin overcrowded runners/foliage", "Choose resistant cultivars"],
        "treatment": ["Remove scorched outer leaves", "Improve airflow and drainage", "Avoid overhead evening watering"],
        "care": ["Keep beds weed-free", "Mulch around base", "Renew beds periodically"],
    },
    "esca": {
        "name": "Esca (Black Measles)",
        "scientific_name": "Phaeomoniella / Phaeoacremonium spp.",
        "category": "Fungal",
        "default_severity": "Severe",
        "spread_rate": "Low to Moderate",
        "contagious": True,
        "description": "Fungal trunk disease of grapevines producing distinctive 'tiger-stripe' leaf yellowing and dark berry spots.",
        "symptoms": ["Tiger-stripe yellow/red/brown patterns between leaf veins", "Dark speckled spots on berries", "Sudden wilting in severe trunk cases"],
        "causes": ["Wood-rot fungi entering through pruning wounds", "Heat and water stress amplifying symptoms"],
        "prevention": ["Prune during dry weather and protect large wounds", "Disinfect pruning shears between vines", "Avoid stressful water deficits"],
        "treatment": ["Prune out dead wood back to healthy tissue", "Mark and monitor symptomatic vines closely", "Consult viticulture extension specialists for trunk renewal options"],
        "care": ["Maintain steady irrigation", "Balance canopy load", "Remove severely declined vines"],
    },
    "huanglongbing": {
        "name": "Citrus Greening (HLB)",
        "scientific_name": "Candidatus Liberibacter asiaticus",
        "category": "Bacterial",
        "default_severity": "Critical",
        "spread_rate": "High",
        "contagious": True,
        "description": "Serious bacterial disease of citrus spread by the Asian citrus psyllid, causing blotchy yellowing and bitter, lopsided fruit.",
        "symptoms": ["Asymmetrical blotchy yellow mottling on leaves", "Small, lopsided, greenish bitter fruit", "Twig dieback and stunted growth"],
        "causes": ["Bacteria transmitted by Asian citrus psyllid insects", "Infected nursery trees"],
        "prevention": ["Plant only certified disease-free nursery stock", "Monitor closely for psyllids", "Follow regional citrus quarantine rules"],
        "treatment": ["No cure exists once trees are infected", "Contact local agricultural authorities immediately for confirmed cases", "Remove infected trees as advised to protect neighboring citrus"],
        "care": ["Support healthy trees with balanced micronutrients", "Inspect young flush regularly for psyllids", "Maintain clean grove perimeters"],
    },
}

HEALTHY_PROFILE: Dict[str, Any] = {
    "name": "Healthy",
    "scientific_name": "No pathogen detected",
    "category": "Healthy",
    "default_severity": "None",
    "spread_rate": "None",
    "contagious": False,
    "description": "No visible signs of disease or pest damage were detected on this leaf. The tissue displays healthy green coloration and uniform structure.",
    "symptoms": [
        "Even, vibrant green leaf coloration",
        "Intact leaf margins with no curling or necrosis",
        "No visible fungal growth, pustules, stippling, or viral mottling",
    ],
    "causes": [
        "No disease pathogen identified",
        "Healthy plant nutrition, airflow, and watering balance",
    ],
    "prevention": [
        "Continue weekly visual checks of both upper and lower leaf surfaces",
        "Keep watering consistent at the root zone in the morning",
        "Maintain generous spacing and good airflow between plants",
        "Practice seasonal crop rotation and keep beds clear of debris",
    ],
    "treatment": [
        "No treatment needed — this plant appears healthy!",
        "Continue regular preventive care and avoid unnecessary sprays",
    ],
    "care": [
        "Water deeply at the base when the top inch of soil feels dry",
        "Ensure adequate sunlight suited to the crop species",
        "Use organic mulch to conserve moisture and deter splash-borne soil spores",
        "Inspect new growth after humid or rainy periods as an early safeguard",
    ],
}


def parse_class_label(label: str) -> Tuple[str, str, bool]:
    """Accurately parse ALL PlantVillage class naming conventions into (plant, disease, is_healthy).

    Handles:
      - 'Pepper__bell___Bacterial_spot' -> ('Bell Pepper', 'Bacterial Spot', False)
      - 'Potato___Early_blight'         -> ('Potato', 'Early Blight', False)
      - 'Tomato_Bacterial_spot'         -> ('Tomato', 'Bacterial Spot', False)
      - 'Tomato__Target_Spot'           -> ('Tomato', 'Target Spot', False)
      - 'Tomato__Tomato_YellowLeaf__Curl_Virus' -> ('Tomato', 'Yellow Leaf Curl Virus', False)
      - 'Tomato_Spider_mites_Two_spotted_spider_mite' -> ('Tomato', 'Two-Spotted Spider Mite', False)
      - 'Tomato__Tomato_mosaic_virus'   -> ('Tomato', 'Tomato Mosaic Virus', False)
      - 'Tomato_healthy'                -> ('Tomato', 'Healthy', True)
    """
    raw = str(label or "").strip()
    is_healthy = "healthy" in raw.lower()

    # Exact clean mapping for known PlantVillage classes
    known = {
        "pepper__bell___bacterial_spot": ("Bell Pepper", "Bacterial Spot"),
        "pepper__bell___healthy": ("Bell Pepper", "Healthy"),
        "pepper,_bell___bacterial_spot": ("Bell Pepper", "Bacterial Spot"),
        "pepper,_bell___healthy": ("Bell Pepper", "Healthy"),
        "potato___early_blight": ("Potato", "Early Blight"),
        "potato___late_blight": ("Potato", "Late Blight"),
        "potato___healthy": ("Potato", "Healthy"),
        "tomato_bacterial_spot": ("Tomato", "Bacterial Spot"),
        "tomato___bacterial_spot": ("Tomato", "Bacterial Spot"),
        "tomato_early_blight": ("Tomato", "Early Blight"),
        "tomato___early_blight": ("Tomato", "Early Blight"),
        "tomato_late_blight": ("Tomato", "Late Blight"),
        "tomato___late_blight": ("Tomato", "Late Blight"),
        "tomato_leaf_mold": ("Tomato", "Leaf Mold"),
        "tomato___leaf_mold": ("Tomato", "Leaf Mold"),
        "tomato_septoria_leaf_spot": ("Tomato", "Septoria Leaf Spot"),
        "tomato___septoria_leaf_spot": ("Tomato", "Septoria Leaf Spot"),
        "tomato_spider_mites_two_spotted_spider_mite": ("Tomato", "Two-Spotted Spider Mite"),
        "tomato___spider_mites_two-spotted_spider_mite": ("Tomato", "Two-Spotted Spider Mite"),
        "tomato__target_spot": ("Tomato", "Target Spot"),
        "tomato___target_spot": ("Tomato", "Target Spot"),
        "tomato__tomato_yellowleaf__curl_virus": ("Tomato", "Yellow Leaf Curl Virus"),
        "tomato___tomato_yellow_leaf_curl_virus": ("Tomato", "Yellow Leaf Curl Virus"),
        "tomato__tomato_mosaic_virus": ("Tomato", "Tomato Mosaic Virus"),
        "tomato___tomato_mosaic_virus": ("Tomato", "Tomato Mosaic Virus"),
        "tomato_healthy": ("Tomato", "Healthy"),
        "tomato___healthy": ("Tomato", "Healthy"),
    }
    key = raw.lower()
    if key in known:
        p, d = known[key]
        return p, d, is_healthy

    # Generic parser for any additional 38-class PlantVillage folders
    if "___" in raw:
        plant_raw, disease_raw = raw.split("___", 1)
    elif "__" in raw:
        plant_raw, disease_raw = raw.split("__", 1)
    elif "_" in raw:
        plant_raw, disease_raw = raw.split("_", 1)
    else:
        return raw.replace("_", " ").title(), ("Healthy" if is_healthy else "Unknown"), is_healthy

    plant = re.sub(r"[_,]+", " ", plant_raw).strip().title()
    plant = re.sub(r"\s+", " ", plant)
    disease = re.sub(r"[_]+", " ", disease_raw).strip()
    disease = re.sub(r"\s+", " ", disease).title()
    if is_healthy:
        disease = "Healthy"
    return plant, disease, is_healthy


def _match_profile_key(class_name: str) -> str | None:
    k = class_name.lower()
    if "healthy" in k:
        return "__healthy__"
    mapping = [
        ("yellowleaf", "yellow_leaf_curl"),
        ("yellow_leaf_curl", "yellow_leaf_curl"),
        ("mosaic", "mosaic_virus"),
        ("spider_mite", "spider_mites"),
        ("septoria", "septoria_leaf_spot"),
        ("leaf_mold", "leaf_mold"),
        ("target_spot", "target_spot"),
        ("early_blight", "early_blight"),
        ("late_blight", "late_blight"),
        ("bacterial_spot", "bacterial_spot"),
        ("black_rot", "black_rot"),
        ("powdery", "powdery_mildew"),
        ("scab", "scab"),
        ("rust", "rust"),
        ("scorch", "leaf_scorch"),
        ("esca", "esca"),
        ("haunglongbing", "huanglongbing"),
        ("huanglongbing", "huanglongbing"),
        ("greening", "huanglongbing"),
        ("leaf_blight", "leaf_blight"),
        ("leaf_spot", "leaf_spot"),
    ]
    for token, prof_key in mapping:
        if token in k:
            return prof_key
    return None


def get_info(class_name: str) -> Dict[str, Any]:
    """Return full 10-field structured disease knowledge profile for any class label."""
    plant, disease, is_healthy = parse_class_label(class_name)
    prof_key = _match_profile_key(class_name)
    if prof_key == "__healthy__" or is_healthy:
        base = dict(HEALTHY_PROFILE)
    elif prof_key and prof_key in DISEASE_PROFILES:
        base = dict(DISEASE_PROFILES[prof_key])
    else:
        base = {
            "name": disease,
            "scientific_name": "Consult specialist",
            "category": "Unknown",
            "default_severity": "Unknown",
            "spread_rate": "Unknown",
            "contagious": False,
            "description": "Detailed clinical notes for this condition are not in the local knowledge base yet.",
            "symptoms": ["Visual discoloration or abnormality detected on foliage"],
            "causes": ["Possible fungal, bacterial, viral, pest, or environmental factor"],
            "prevention": ["Isolate affected plants from healthy ones", "Maintain good airflow and dry foliage"],
            "treatment": ["Consult a certified local agricultural extension officer for accurate field confirmation"],
            "care": ["Monitor progression over the next several days and record changes"],
        }

    base["plant"] = plant
    base["disease"] = disease
    base["is_healthy"] = is_healthy
    base["label"] = class_name
    return base


def all_diseases(active_classes: List[str] | None = None) -> List[Dict[str, Any]]:
    """Return the full disease library. If active_classes is provided, tag which entries the loaded model detects."""
    active_keys = set()
    active_crops_by_key: Dict[str, List[str]] = {}
    if active_classes:
        for cls in active_classes:
            plant, _, is_healthy = parse_class_label(cls)
            pk = "__healthy__" if is_healthy else _match_profile_key(cls)
            if pk:
                active_keys.add(pk)
                active_crops_by_key.setdefault(pk, [])
                if plant not in active_crops_by_key[pk]:
                    active_crops_by_key[pk].append(plant)

    result: List[Dict[str, Any]] = []
    for key, prof in DISEASE_PROFILES.items():
        entry = dict(prof)
        entry["id"] = key
        entry["in_active_model"] = key in active_keys
        entry["crops"] = active_crops_by_key.get(key, [])
        result.append(entry)
    return result

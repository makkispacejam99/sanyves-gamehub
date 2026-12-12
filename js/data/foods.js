// Catálogo de alimentos por categoría

window.SYG = window.SYG || {};

(function () {
  const CATEGORIES = {
    daily: {
      id: "daily",
      label: "Diario",
      basket: "Cesta verde",
      color: "green",
      short: "Todos los días",
      description:
        "Frutas, verduras, huevo y pescado. Son la base de una alimentación sana.",
      examples: "Manzana · Zanahoria · Brócoli · Huevo · Pescado",
    },
    moderate: {
      id: "moderate",
      label: "Moderado",
      basket: "Cesta amarilla",
      color: "yellow",
      short: "Con medida",
      description:
        "Pan, arroz, tortilla, papa, maíz y leche. Se disfrutan en porciones medidas.",
      examples: "Pan · Arroz · Tortilla · Papa · Maíz · Leche",
    },
    occasional: {
      id: "occasional",
      label: "Ocasional",
      basket: "Cesta roja",
      color: "red",
      short: "De vez en cuando",
      description:
        "Chocolate, galletas, croissant, refresco, hamburguesa y pizza. Para ocasiones especiales.",
      examples: "Chocolate · Galleta · Refresco · Hamburguesa · Pizza",
    },
  };

  const FOODS = [
    { id: "manzana", name: "Manzana", cat: "daily", img: "assets/food/daily/Manzana.png" },
    { id: "zanahoria", name: "Zanahoria", cat: "daily", img: "assets/food/daily/Zanahoria.png" },
    { id: "tomate", name: "Tomate", cat: "daily", img: "assets/food/daily/Tomate.png" },
    { id: "brocoli", name: "Brócoli", cat: "daily", img: "assets/food/daily/Brocoli.png" },
    { id: "huevo", name: "Huevo", cat: "daily", img: "assets/food/daily/Huevo.png" },
    { id: "pescado", name: "Pescado", cat: "daily", img: "assets/food/daily/Pescado.png" },
    { id: "pan", name: "Pan", cat: "moderate", img: "assets/food/moderately/Pan.png" },
    { id: "arroz", name: "Arroz", cat: "moderate", img: "assets/food/moderately/Arroz.png" },
    { id: "tortilla", name: "Tortilla", cat: "moderate", img: "assets/food/moderately/Tortilla.png" },
    { id: "papa", name: "Papa", cat: "moderate", img: "assets/food/moderately/Papa.png" },
    { id: "maiz", name: "Maíz", cat: "moderate", img: "assets/food/moderately/Maiz.png" },
    { id: "leche", name: "Leche", cat: "moderate", img: "assets/food/moderately/Leche.png" },
    { id: "chocolate", name: "Chocolate", cat: "occasional", img: "assets/food/occasionally/Chocolate.png" },
    { id: "galleta", name: "Galleta", cat: "occasional", img: "assets/food/occasionally/Galleta.png" },
    { id: "croissant", name: "Croissant", cat: "occasional", img: "assets/food/occasionally/Croissant.png" },
    { id: "refresco", name: "Refresco", cat: "occasional", img: "assets/food/occasionally/Soda.png" },
    { id: "hamburguesa", name: "Hamburguesa", cat: "occasional", img: "assets/food/occasionally/Hamburgesa.png" },
    { id: "pizza", name: "Pizza", cat: "occasional", img: "assets/food/occasionally/Pizza.png" },
  ];

  function byCategory(cat) {
    return FOODS.filter((food) => food.cat === cat);
  }

  function src(food) {
    return encodeURI(food.img);
  }

  const UI_SPRITES = [
    "assets/food/ui/Cesta.png",
    "assets/food/ui/Reloj.png",
    "assets/food/ui/x2.png",
    "assets/food/ui/Iman.png",
    "assets/food/ui/Play.png",
    "assets/food/ui/Pause.png",
    "assets/food/ui/Home.png",
    "assets/food/ui/Sound_on.png",
    "assets/food/ui/Sound_off.png",
  ];

  const preloaded = [];

  function loadSprite(url) {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    if (typeof img.decode === "function") img.decode().catch(() => {});
    preloaded.push(img);
  }

  function preload() {
    if (preloaded.length) return;
    FOODS.forEach((food) => loadSprite(src(food)));
    UI_SPRITES.forEach(loadSprite);
  }

  SYG.Foods = {
    CATEGORIES,
    byCategory,
    src,
    preload,
  };
})();

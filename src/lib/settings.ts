// Las pantallas de Ajustes, con su título.
export const settingsTitles = {
  list: 'Ajustes',
  account: 'Tu cuenta',
  password: 'Contraseña',
  calories: 'Calorías',
  weight: 'Tu meta',
  checklist: 'Tu checklist',
  reminders: 'Avisos',
  foods: 'Lo tuyo',
  food: 'Alimento',
  dish: 'Plato',
  ingredient: 'Ingrediente',
  mascot: 'Tu mascota',
  look: 'Aspecto',
  privacy: 'Privacidad',
  export: 'Tus datos',
}
export type SettingsPage = keyof typeof settingsTitles

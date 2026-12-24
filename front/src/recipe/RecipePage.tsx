import { data, type LoaderFunctionArgs, useLoaderData } from 'react-router'
import { getRecipe } from '../api/recipes'
import { PageHeader } from '../app/PageHeader'

export async function recipeLoader({ params }: LoaderFunctionArgs) {
  const recipe = await getRecipe(params.id ?? '')
  if (!recipe) throw data(null, { status: 404 })
  return recipe
}

export function RecipePage() {
  const recipe = useLoaderData<typeof recipeLoader>()

  return (
    <>
      <PageHeader title={recipe.title} />
      <main className="mx-auto max-w-7xl px-4 py-8 text-lg md:px-16">Bientôt ici.</main>
    </>
  )
}

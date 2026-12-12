import { screen } from "@testing-library/react"
import { expect, it } from "vitest"

import { TopRepos } from "@/features/profile/components/TopRepos"
import { renderWithProviders } from "@/test/render"

it("explains the empty state and links to creating a repo", () => {
  renderWithProviders(<TopRepos login="ada" repos={[]} />)

  expect(screen.getByText(/no public repos yet/i)).toBeInTheDocument()
  expect(screen.getByRole("link")).toHaveAttribute("href", "https://github.com/new")
})

it("lists repos without the empty state when there are some", () => {
  renderWithProviders(
    <TopRepos
      login="ada"
      repos={[{ fullName: "ada/engine", stars: 10, forks: 2, language: "Rust", isOrg: false }]}
    />
  )

  expect(screen.queryByText(/no public repos yet/i)).not.toBeInTheDocument()
  expect(screen.getByRole("link")).toHaveAttribute("href", "https://github.com/ada/engine")
})

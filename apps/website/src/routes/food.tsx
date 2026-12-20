import { createFileRoute } from "@tanstack/react-router";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState } from "react";
import type { Id } from "../../convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "#/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select";
import { Plus, Search, X } from "lucide-react";
import { Input } from "#/components/ui/input";
import { Button } from "#/components/ui/button";
import { Label } from "#/components/ui/label";

export const Route = createFileRoute("/food")({
  component: Food,
});

function Food() {
  const ingredients = useQuery(api.ingredients.list, {});
  const addStorage = useMutation(api.storage.add);
  const createIngredient = useMutation(api.ingredients.create);
  const offSearch = useAction(api.foodSearch.search);

  const [open, setOpen] = useState(false);

  return (
    <main className="page-wrap px-4 py-12">
      <section className="island-shell rounded-2xl p-6 sm:p-8">
        <p className="island-kicker mb-2">Food</p>
        <h1 className="display-title mb-3 text-4xl font-bold text-[var(--sea-ink)] sm:text-5xl">
          Today
        </h1>
        <p className="m-0 max-w-3xl text-base leading-8 text-[var(--sea-ink-soft)]">
          TanStack Start gives you type-safe routing, server functions, and modern SSR defaults. Use
          this as a clean foundation, then layer in your own routes, styling, and add-ons.
        </p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> Add ingredient
            </Button>
          </DialogTrigger>
          <AddDialog
            onClose={() => setOpen(false)}
            ingredients={ingredients ?? []}
            onSearchOFF={offSearch}
            onCreateIngredient={createIngredient}
            onAddStorage={addStorage}
          />
        </Dialog>
      </section>
    </main>
  );
}

type OFFResult = {
  openFoodFactsId: string;
  name: string;
  brand: string;
  nutrition: {
    perQuantity: number;
    unit: string;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
  };
};

const UNITS = ["g", "ml", "serving", "piece"];

function AddDialog({
  onClose,
  ingredients,
  onSearchOFF,
  onCreateIngredient,
  onAddStorage,
}: {
  onClose: () => void;
  ingredients: { _id: Id<"ingredients">; name: string }[];
  onSearchOFF: (args: { query: string }) => Promise<OFFResult[]>;
  onCreateIngredient: (args: {
    name: string;
    openFoodFactsId?: string;
    defaultUnit: string;
    isStaple: boolean;
    nutrition?: OFFResult["nutrition"];
  }) => Promise<Id<"ingredients">>;
  onAddStorage: (args: {
    ingredientId: Id<"ingredients">;
    quantity: number;
    unit: string;
    expDate?: string;
  }) => Promise<unknown>;
}) {
  const [tab, setTab] = useState<"search" | "manual" | "existing">("existing");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<OFFResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<{
    name: string;
    ingredientId?: Id<"ingredients">;
    off?: OFFResult;
    defaultUnit: string;
  } | null>(null);

  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("g");
  const [expDate, setExpDate] = useState("");
  const [staple, setStaple] = useState(false);
  const [manualName, setManualName] = useState("");

  async function doSearch() {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const r = await onSearchOFF({ query });
      setResults(r);
    } finally {
      setSearching(false);
    }
  }

  async function submit() {
    if (!quantity || !picked) return;
    let ingredientId = picked.ingredientId;
    if (!ingredientId) {
      ingredientId = await onCreateIngredient({
        name: picked.name,
        openFoodFactsId: picked.off?.openFoodFactsId,
        defaultUnit: picked.defaultUnit,
        isStaple: staple,
        nutrition: picked.off?.nutrition,
      });
    }
    await onAddStorage({
      ingredientId,
      quantity: Number(quantity),
      unit,
      expDate: expDate || undefined,
    });
    onClose();
  }

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle className="font-serif text-2xl">Add to cupboard</DialogTitle>
      </DialogHeader>

      {!picked && (
        <>
          <div className="flex gap-1 text-sm mb-3">
            {(["existing", "search", "manual"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-3 py-1.5 rounded-full ${tab === t ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted"}`}
              >
                {t === "existing"
                  ? "From your list"
                  : t === "search"
                    ? "Search foods"
                    : "Add manually"}
              </button>
            ))}
          </div>

          {tab === "existing" && (
            <div className="max-h-72 overflow-auto space-y-1">
              {ingredients.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No ingredients yet — try search or add manually.
                </p>
              ) : (
                ingredients.map((i) => (
                  <button
                    key={i._id}
                    onClick={() =>
                      setPicked({
                        name: i.name,
                        ingredientId: i._id,
                        defaultUnit: "g",
                      })
                    }
                    className="w-full text-left px-3 py-2 rounded-md hover:bg-muted text-sm"
                  >
                    {i.name}
                  </button>
                ))
              )}
            </div>
          )}

          {tab === "search" && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. oat milk, lentils"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && doSearch()}
                />
                <Button onClick={doSearch} disabled={searching} variant="secondary">
                  <Search className="h-4 w-4" />
                </Button>
              </div>
              <div className="max-h-72 overflow-auto space-y-1">
                {searching && <p className="text-sm text-muted-foreground">Searching…</p>}
                {!searching &&
                  results.map((r) => (
                    <button
                      key={r.openFoodFactsId + r.name}
                      onClick={() =>
                        setPicked({
                          name: r.brand ? `${r.name} (${r.brand})` : r.name,
                          off: r,
                          defaultUnit: r.nutrition.unit,
                        })
                      }
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-muted"
                    >
                      <div className="text-sm">{r.name}</div>
                      {r.brand && <div className="text-xs text-muted-foreground">{r.brand}</div>}
                    </button>
                  ))}
              </div>
            </div>
          )}

          {tab === "manual" && (
            <div className="space-y-3">
              <div>
                <Label>Name</Label>
                <Input
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="e.g. Tahini"
                />
              </div>
              <Button
                onClick={() =>
                  manualName.trim() && setPicked({ name: manualName.trim(), defaultUnit: "g" })
                }
                disabled={!manualName.trim()}
              >
                Continue
              </Button>
            </div>
          )}
        </>
      )}

      {picked && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="font-serif text-lg">{picked.name}</div>
            <button
              onClick={() => setPicked(null)}
              className="text-muted-foreground hover:text-foreground p-1 rounded hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Quantity</Label>
              <Input
                type="number"
                inputMode="decimal"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="0"
              />
            </div>
            <div>
              <Label>Unit</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Expiry (optional)</Label>
            <Input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} />
          </div>

          {!picked.ingredientId && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={staple}
                onChange={(e) => setStaple(e.target.checked)}
              />
              Mark as staple
            </label>
          )}

          <Button onClick={submit} disabled={!quantity} className="w-full">
            Add to cupboard
          </Button>
        </div>
      )}
    </DialogContent>
  );
}

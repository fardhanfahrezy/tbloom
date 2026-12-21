<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Decoration;
use App\Models\Filling;
use App\Models\Flavor;
use App\Models\Size;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CakeOptionController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/options/index', [
            'sizes' => Size::query()->orderBy('name')->get(),
            'flavors' => Flavor::query()->orderBy('name')->get(),
            'fillings' => Filling::query()->orderBy('name')->get(),
            'decorations' => Decoration::query()->orderBy('sort_order')->orderBy('id')->get(),
        ]);
    }

    public function store(Request $request, string $type): RedirectResponse
    {
        abort_if($type === 'decorations', 404);

        $modelClass = $this->resolveModelClass($type);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'default_price' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'name.required' => 'Nama opsi wajib diisi.',
        ]);

        $modelClass::query()->create([
            'name' => $validated['name'],
            'default_price' => (int) ($validated['default_price'] ?? 0),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return back()->with('success', 'Opsi kue berhasil ditambahkan.');
    }

    public function update(Request $request, string $type, int $id): RedirectResponse
    {
        $model = $this->resolveModelClass($type)::query()->findOrFail($id);

        if ($type === 'decorations') {
            $validated = $request->validate([
                'default_price' => ['required', 'integer', 'min:0'],
                'is_active' => ['required', 'boolean'],
            ]);

            $model->update([
                'default_price' => (int) $validated['default_price'],
                'is_active' => (bool) $validated['is_active'],
            ]);

            return back()->with('success', 'Opsi hiasan berhasil diperbarui.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'default_price' => ['sometimes', 'integer', 'min:0'],
            'is_active' => ['required', 'boolean'],
        ], [
            'name.required' => 'Nama opsi wajib diisi.',
        ]);

        $model->update($validated);

        return back()->with('success', 'Opsi kue berhasil diperbarui.');
    }

    public function destroy(string $type, int $id): RedirectResponse
    {
        abort_if($type === 'decorations', 404);

        $model = $this->resolveModelClass($type)::query()->findOrFail($id);
        $model->delete();

        return back()->with('success', 'Opsi kue berhasil dihapus.');
    }

    /**
     * @return class-string<Model>
     */
    private function resolveModelClass(string $type): string
    {
        return match ($type) {
            'sizes' => Size::class,
            'flavors' => Flavor::class,
            'fillings' => Filling::class,
            'decorations' => Decoration::class,
            default => abort(404),
        };
    }
}

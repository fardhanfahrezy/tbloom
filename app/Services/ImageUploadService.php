<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Format;
use Intervention\Image\Laravel\Facades\Image;
use RuntimeException;

class ImageUploadService
{
    public function storeAsWebp(
        UploadedFile $file,
        string $directory,
        int $maxWidth = 1200,
        int $quality = 82,
    ): string {
        $directory = trim($directory, '/');

        try {
            $encoded = Image::decodePath($file->getRealPath())
                ->scaleDown(width: $maxWidth)
                ->encodeUsingFormat(Format::WEBP, quality: $quality);

            $path = $directory.'/'.Str::ulid()->toBase32().'.webp';
            $stored = Storage::disk('public')->put($path, (string) $encoded);

            if (! $stored) {
                throw new RuntimeException('Gagal menyimpan gambar WebP ke penyimpanan.');
            }

            return $path;
        } catch (\Throwable $exception) {
            Log::warning('ImageUploadService WebP conversion fallback triggered', [
                'directory' => $directory,
                'mime' => $file->getClientMimeType(),
                'message' => $exception->getMessage(),
            ]);

            $storedPath = $file->store($directory, 'public');

            if (! is_string($storedPath) || $storedPath === '') {
                throw new RuntimeException('Gagal mengunggah file gambar ke penyimpanan.', 0, $exception);
            }

            return $storedPath;
        }
    }
}

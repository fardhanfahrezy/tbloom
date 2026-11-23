<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Format;
use Intervention\Image\Laravel\Facades\Image;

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

            Storage::disk('public')->put($path, (string) $encoded);

            return $path;
        } catch (\Throwable $exception) {
            Log::warning('ImageUploadService WebP conversion fallback triggered', [
                'directory' => $directory,
                'mime' => $file->getClientMimeType(),
                'message' => $exception->getMessage(),
            ]);

            return (string) $file->store($directory, 'public');
        }
    }
}

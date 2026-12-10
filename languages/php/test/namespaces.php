<?php
namespace App\Http\Controllers;

use App\Models\Plant;
use App\Models\{Pot, Soil as Dirt};
use function App\Support\water;
use const App\Support\MAX_LIGHT;

class GardenController extends \App\Http\Controller implements \JsonSerializable
{
    use HasPlants, Watered {
        Watered::schedule insteadof HasPlants;
    }

    public function index(): \Illuminate\Http\Response
    {
        $plant = Plant::query()->where('kind', 'fern')->first();
        return namespace\helper($plant instanceof Plant ? $plant : null);
    }
}
